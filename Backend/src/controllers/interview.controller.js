const pdfParse = require("pdf-parse")
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")


/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */

async function generateInterViewReportController(req, res) {
    const { selfDescription, jobDescription } = req.body

    // Handle missing file: allow using selfDescription alone
    let resumeText = ""

    if (req.file) {
        // Only PDF files are supported by the current parser
        if (req.file.mimetype !== "application/pdf") {
            return res.status(400).json({ message: "Only PDF resume uploads are supported currently. Please upload a PDF." })
        }

        try {
            const resumeContent = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
            resumeText = resumeContent.text || ""
        } catch (err) {
            console.error("Error parsing PDF:", err)
            return res.status(400).json({ message: "Failed to parse uploaded PDF. Ensure the file is a valid PDF." })
        }
    } else {
        // no file uploaded, fallback to selfDescription as resume content
        resumeText = selfDescription || ""
    }

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription,
        jobDescription
    })

    console.log('Inputs to AI:', { resumeLength: resumeText?.length || 0, selfDescriptionLength: selfDescription?.length || 0, jobDescriptionLength: jobDescription?.length || 0 })
    console.log('AI returned:', interViewReportByAi)

    // Ensure AI output contains required fields; provide sensible defaults when missing
    const pick = (obj, ...keys) => {
        for (const k of keys) if (obj && Object.prototype.hasOwnProperty.call(obj, k)) return obj[k]
        return undefined
    }

    const rawMatch = pick(interViewReportByAi, 'matchScore', 'match_score', 'match_score%', 'overall_match_score', 'overallMatchScore', 'match', 'match_percent', 'matchPercentage')
    let parsedMatchScore = 0
    if (typeof rawMatch === 'number') parsedMatchScore = rawMatch
    else if (typeof rawMatch === 'string') {
        const fractionMatch = rawMatch.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/)
        if (fractionMatch) {
            parsedMatchScore = Number(fractionMatch[1]) / Number(fractionMatch[2]) * 100
        } else {
            const percentMatch = rawMatch.match(/(\d+(?:\.\d+)?)(?:\s*%$)?/)
            parsedMatchScore = percentMatch ? Number(percentMatch[1]) : 0
        }
    }
    parsedMatchScore = Number.isFinite(parsedMatchScore) ? Math.max(0, Math.min(100, parsedMatchScore)) : 0

    const normalizeQuestions = (raw) => {
        if (!Array.isArray(raw)) return []
        return raw.map(item => {
            if (typeof item === 'string') {
                return { question: item, intention: '', answer: '' }
            }
            return {
                question: item.question || item.title || String(item || ''),
                intention: item.intention || item.explanation || '',
                answer: item.answer || item.response || ''
            }
        })
    }

    const rawRecQs = pick(interViewReportByAi, 'technicalQuestions', 'recommended_interview_questions', 'recommendedInterviewQuestions')
    const technicalQuestions = normalizeQuestions(rawRecQs || interViewReportByAi?.technicalQuestions)

    const rawBehQs = pick(interViewReportByAi, 'behavioralQuestions', 'behavioral_questions', 'behavioralRecommendations')
    const behavioralQuestions = normalizeQuestions(rawBehQs || interViewReportByAi?.behavioralQuestions)

    const rawSkillGaps = pick(interViewReportByAi, 'skillGaps', 'skill_gaps', 'areas_for_improvement', 'areasForImprovement')
    let skillGaps = []
    if (Array.isArray(rawSkillGaps) && rawSkillGaps.length > 0) {
        if (typeof rawSkillGaps[0] === 'string') {
            skillGaps = rawSkillGaps.map(gap => ({ skill: String(gap), severity: 'medium' }))
        } else {
            skillGaps = rawSkillGaps.map(gap => {
                const severity = String(gap.severity || 'medium').toLowerCase()
                return {
                    skill: gap.skill ? String(gap.skill) : String(gap || ''),
                    severity: [ 'low', 'medium', 'high' ].includes(severity) ? severity : 'medium'
                }
            })
        }
    }

    const rawRoadmap = pick(interViewReportByAi, 'preparationPlan', 'preparation_plan', 'roadmap', 'technical_assessment_breakdown')
    let preparationPlan = []
    if (Array.isArray(rawRoadmap) && rawRoadmap.length > 0) {
        if (typeof rawRoadmap[0] === 'string') {
            preparationPlan = rawRoadmap.map((item, index) => ({ day: index + 1, focus: String(item), tasks: [String(item)] }))
        } else {
            preparationPlan = rawRoadmap.map(day => ({
                day: Number(day.day || day.dayNumber || day.dayIndex || (day.day ? 0 : 0)) || 0,
                focus: day.focus || day.title || String(day || ''),
                tasks: Array.isArray(day.tasks) ? day.tasks.map(String) : [String(day.task || day || '')]
            }))
        }
    }

    const strengths = pick(interViewReportByAi, 'strengths', 'strengths_summary') || []
    const areasForImprovement = pick(interViewReportByAi, 'areas_for_improvement', 'areasForImprovement') || []
    const projectEvaluations = pick(interViewReportByAi, 'project_evaluations', 'projectEvaluations') || []
    const finalRecommendation = pick(interViewReportByAi, 'final_recommendation', 'finalRecommendation', 'executive_summary') || ''

    const safeAi = {
        title: pick(interViewReportByAi, 'title', 'candidate_name') || jobDescription?.slice(0, 100) || 'Job Title',
        matchScore: parsedMatchScore,
        technicalQuestions,
        behavioralQuestions,
        skillGaps,
        preparationPlan,
        strengths,
        areasForImprovement,
        projectEvaluations,
        finalRecommendation
    }

    if (safeAi.technicalQuestions.length === 0) {
        safeAi.technicalQuestions = [
            {
                question: 'Describe your most relevant technical experience for the role and how it matches the job requirements.',
                intention: 'Assess the candidate’s real-world technical fit for the position.',
                answer: 'Share your relevant project or work experience, focusing on technologies, systems, and outcomes that align with the job description.'
            }
        ]
    }

    if (safeAi.behavioralQuestions.length === 0) {
        safeAi.behavioralQuestions = [
            {
                question: 'Tell me about a time you worked through a challenging technical problem and what you learned.',
                intention: 'Determine how the candidate handles technical obstacles and learns from experience.',
                answer: 'Describe the situation, the steps you took to solve it, and the outcome, including any improvements or lessons learned.'
            }
        ]
    }

    let interviewReport
    try {
        interviewReport = await interviewReportModel.create({
            user: req.user.id,
            resume: resumeText,
            selfDescription,
            jobDescription,
            ...safeAi
        })
    } catch (err) {
        console.error('InterviewReport create failed', err)
        console.error('Safe AI payload:', JSON.stringify(safeAi, null, 2))
        return res.status(500).json({ message: 'Failed to save interview report', error: err.message })
    }

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    })

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    const interviewReport = await interviewReportModel.findById(interviewReportId)

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    res.send(pdfBuffer)
}

module.exports = { generateInterViewReportController, getInterviewReportByIdController, getAllInterviewReportsController, generateResumePdfController }