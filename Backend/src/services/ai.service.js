const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")
// puppeteer is required lazily inside generatePdfFromHtml to avoid loading it
// when the AI service is not used or puppeteer is not installed in some envs.

// Lazy-initialize GoogleGenAI client only when API key is present and functions are called.
let aiClient = null
function getAiClient() {
    if (aiClient) return aiClient
    const apiKey = process.env.GOOGLE_GENAI_API_KEY
    if (!apiKey) return null
    const { GoogleGenAI } = require("@google/genai")
    aiClient = new GoogleGenAI({ apiKey })
    return aiClient
}


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {

    const prompt = `You are generating a machine-readable interview report in JSON format only. Do not include any additional text outside the JSON object.

Return an object with these exact properties:
- title: string
- matchScore: number between 0 and 100
- technicalQuestions: array of objects with { question, intention, answer }
- behavioralQuestions: array of objects with { question, intention, answer }
- skillGaps: array of objects with { skill, severity } where severity is low/medium/high
- preparationPlan: array of objects with { day, focus, tasks }
- strengths: array of strings
- areas_for_improvement: array of strings
- project_evaluations: array of strings
- final_recommendation: string

Use the following inputs to build the report:
Resume: ${resume}
Self Description: ${selfDescription}
Job Description: ${jobDescription}

If a section cannot be generated, return an empty array for that section. Do not omit any of the required top-level properties.
`

    const ai = getAiClient()
    if (!ai) throw new Error('Google GenAI API key not configured')

    console.log('AI request prompt (truncated):', prompt.slice(0, 1000))

    const response = await ai.models.generateContent({
        model: "gemini-flash-latest",
        contents: [{ type: 'text', text: prompt }],
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(interviewReportSchema),
        }
    })

    console.log('AI raw response text (first 200 chars):', String(response?.text).slice(0, 200))

    try {
        return JSON.parse(response.text)
    } catch (err) {
        console.error('Failed to parse AI response as JSON:', err, 'response.text:', response?.text)
        return {}
    }


}



async function generatePdfFromHtml(htmlContent) {
    let puppeteer
    try {
        puppeteer = require('puppeteer')
    } catch (err) {
        throw new Error('Puppeteer is not installed. Run `npm install puppeteer` in the Backend folder to enable PDF generation.')
    }

    const browser = await puppeteer.launch()
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "networkidle0" })

    const pdfBuffer = await page.pdf({
        format: "A4", margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm"
        }
    })

    await browser.close()

    return pdfBuffer
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
    })

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    const ai = getAiClient()
    if (!ai) throw new Error('Google GenAI API key not configured')

    const response = await ai.models.generateContent({
        model: "gemini-flash-latest",
        contents: [{ type: 'text', text: prompt }],
        config: {
            responseMimeType: "application/json",
            responseSchema: zodToJsonSchema(resumePdfSchema),
        }
    })

    const jsonContent = JSON.parse(response.text)

    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)

    return pdfBuffer

}

module.exports = { generateInterviewReport, generateResumePdf }