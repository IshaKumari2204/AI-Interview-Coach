# Interview Report Generator

An AI-powered interview preparation and resume analysis tool that generates personalized interview reports with match scores, technical/behavioral questions, skill gaps, and preparation roadmaps.

## Overview

This full-stack application analyzes resumes against job descriptions using Google's Gemini AI to:
- Calculate resume-to-job match scores
- Generate targeted technical and behavioral interview questions
- Identify skill gaps and areas for improvement
- Create personalized preparation roadmaps
- Generate PDF reports for download

## Tech Stack

### Backend
- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB with Mongoose
- **AI:** Google Gemini Flash API
- **Utilities:** 
  - `pdfParse` - PDF extraction and text parsing
  - `puppeteer` - PDF generation
  - `zod` - Schema validation
  - `axios` - HTTP client

### Frontend
- **Framework:** React 18
- **Build Tool:** Vite
- **Routing:** React Router
- **State:** React Context API
- **Styling:** SCSS
- **HTTP:** Axios

## Features

✅ Resume Upload (PDF)  
✅ Job Description Input  
✅ Self Description/Summary  
✅ AI-Generated Match Score (0-100%)  
✅ Technical Questions with Model Answers  
✅ Behavioral Questions with Scenarios  
✅ Skill Gap Analysis  
✅ Interview Preparation Roadmap  
✅ Strengths Identification  
✅ PDF Report Download  
✅ Report History & Archive  

## Project Structure

```
PROJ-GENAI/
├── Backend/
│   ├── src/
│   │   ├── app.js                 # Express app setup
│   │   ├── config/
│   │   │   └── database.js        # MongoDB connection
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   └── interview.controller.js
│   │   ├── models/
│   │   │   ├── user.model.js
│   │   │   ├── interviewReport.model.js
│   │   │   └── blacklist.models.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   └── interview.routes.js
│   │   ├── services/
│   │   │   ├── ai.service.js      # Gemini API integration
│   │   │   └── temp.js
│   │   └── middlewares/
│   │       ├── auth.middleware.js
│   │       └── file.middleware.js
│   ├── server.js                  # Entry point
│   └── package.json
│
├── Frontend/
│   ├── src/
│   │   ├── app.routes.jsx         # Route definitions
│   │   ├── App.jsx
│   │   ├── main.jsx               # Entry point
│   │   ├── features/
│   │   │   ├── auth/              # Authentication module
│   │   │   │   ├── pages/
│   │   │   │   ├── components/
│   │   │   │   ├── services/
│   │   │   │   └── hooks/
│   │   │   └── interview/         # Interview report module
│   │   │       ├── pages/
│   │   │       │   ├── Home.jsx   # Form for report generation
│   │   │       │   └── Interview.jsx # Report display
│   │   │       ├── services/
│   │   │       ├── hooks/
│   │   │       └── style/
│   │   └── style/
│   ├── public/
│   ├── vite.config.js
│   └── package.json
│
└── doc.txt                        # Documentation notes
```

## Installation

### Prerequisites
- Node.js 16+
- MongoDB (local or Atlas)
- Google Gemini API Key
- npm or yarn

### Backend Setup

```bash
cd Backend
npm install

# Create .env file
cat > .env << EOF
MONGODB_URI=mongodb://localhost:27017/interview-generator
PORT=5000
GOOGLE_API_KEY=your_gemini_api_key_here
JWT_SECRET=your_jwt_secret
JWT_EXPIRY=7d
EOF

npm run dev
```

### Frontend Setup

```bash
cd Frontend
npm install

# Create .env file (if needed for API URL)
cat > .env << EOF
VITE_API_URL=http://localhost:5000/api
EOF

npm run dev
```

## Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd Backend
npm run dev
# Server runs on http://localhost:5000
```

**Terminal 2 - Frontend:**
```bash
cd Frontend
npm run dev
# App runs on http://localhost:5173
```

### Production Build

**Backend:**
```bash
cd Backend
npm run build  # if applicable
npm start
```

**Frontend:**
```bash
cd Frontend
npm run build
# Deploy `dist/` folder to static host
```

## API Endpoints

### Interview Reports

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/interview/` | Generate new interview report |
| `GET` | `/api/interview/report/:id` | Fetch specific report |
| `GET` | `/api/interview/` | List all user reports |
| `POST` | `/api/interview/pdf/:id` | Download report as PDF |

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/auth/register` | User registration |
| `POST` | `/api/auth/login` | User login |
| `POST` | `/api/auth/logout` | User logout |

## Report Generation Flow

1. **User Input**
   - Upload resume (PDF)
   - Enter job description
   - Optionally provide self-description

2. **Backend Processing**
   - Extract text from PDF resume
   - Validate inputs
   - Send to Gemini AI with structured schema

3. **AI Analysis**
   - Parse resume content
   - Compare against job requirements
   - Generate 5-8 technical questions
   - Generate 4-6 behavioral questions
   - Calculate match score (0-100%)
   - Identify skill gaps
   - Create preparation roadmap

4. **Data Normalization**
   - Backend normalizes AI response (handles multiple field name variants)
   - Validates against Mongoose schema
   - Adds fallback data if needed
   - Stores in MongoDB

5. **Frontend Display**
   - Fetches report by ID
   - Normalizes data for UI consistency
   - Renders match score with color coding
   - Shows technical/behavioral question tabs
   - Displays skill gaps and preparation roadmap

## Key Features In Detail

### Match Score Calculation
- Numeric score (0-100%)
- Color-coded display:
  - 🟢 Green: ≥80% (Strong match)
  - 🟡 Yellow: ≥60% (Moderate match)
  - 🔴 Red: <60% (Needs improvement)

### Question Generation
- Each question includes:
  - Question text
  - **Intention:** Why this question assesses relevant skills
  - **Model Answer:** Example response to guide preparation

### Interview Roadmap
- Day-by-day preparation plan
- Specific focus areas
- Actionable tasks

## Data Models

### Interview Report Schema
```javascript
{
  matchScore: Number,           // 0-100
  title: String,
  technicalQuestions: [{
    question: String,
    intention: String,
    answer: String
  }],
  behavioralQuestions: [{
    question: String,
    intention: String,
    answer: String
  }],
  skillGaps: [{
    skill: String,
    severity: String  // low|medium|high
  }],
  preparationPlan: [{
    day: Number,
    focus: String,
    tasks: [String]
  }],
  strengths: [String],
  areasForImprovement: [String],
  finalRecommendation: String,
  resume: String,               // Raw resume text
  jobDescription: String,
  selfDescription: String,
  user: ObjectId                // Reference to User
}
```

## Recent Updates

### v1.2.0 - Stability & Resilience
- **Fix:** Match score now displays correctly from multiple AI response formats
- **Fix:** Technical and behavioral questions show even with partial AI output
- **Fix:** Backend now generates fallback questions if AI returns empty arrays
- **Improvement:** Frontend normalizes snake_case and camelCase field names
- **Improvement:** Enhanced error messages and logging for debugging
- **Improvement:** Schema made more flexible to handle variant AI outputs

### Known Limitations
- `.docx` resume parsing not yet supported (PDF only)
- PDF generation uses Puppeteer (may differ slightly from browser rendering)
- AI API has rate limits (handle gracefully in production)

## Troubleshooting

### Report Shows Score but No Questions
- Check backend logs for "AI returned:" to see actual AI response
- Ensure PDF resume text is being extracted correctly
- Verify Google API key is valid and has sufficient quota

### "Unable to generate report" Error
- Check MongoDB connection
- Verify Google Gemini API key in .env
- Check file upload size limits (max 5MB)
- Ensure resume or self-description is provided

### CORS Issues
- Verify frontend `VITE_API_URL` matches backend `PORT`
- Check backend CORS middleware configuration

### PDF Generation Fails
- Ensure Puppeteer dependencies are installed
- Verify valid report data exists before PDF generation

## Environment Variables

### Backend (.env)
```
MONGODB_URI=mongodb://localhost:27017/interview-generator
PORT=5000
GOOGLE_API_KEY=sk-...
JWT_SECRET=your-secret-key
JWT_EXPIRY=7d
NODE_ENV=development
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
```

## Contributing

1. Create a feature branch: `git checkout -b feature/your-feature`
2. Make changes and test thoroughly
3. Commit with clear messages: `git commit -m "feat: add feature description"`
4. Push to branch: `git push origin feature/your-feature`
5. Create Pull Request

## License

MIT

## Support

For issues or questions, please review the logs:
- **Backend:** Check console output in Terminal 1
- **Frontend:** Check browser console (F12)
- **Database:** Verify MongoDB connection string

---

**Last Updated:** August 2026  
**Status:** Stable - Interview report generation working end-to-end
