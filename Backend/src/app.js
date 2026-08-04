// imports
const express = require("express")
const cookieParser = require("cookie-parser")
const cors = require("cors")

const app = express() // create an instance of express app, basically creating a server

app.use(express.json()) // middleware to parse incoming JSON requests and make the data available in req.body
app.use(cookieParser()) // middleware to parse cookies from incoming requests and make them available in req.cookies
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true
}))

/* require all the routes here */
const authRouter = require("./routes/auth.routes")
const interviewRouter = require("./routes/interview.routes")


/* using all the routes here */
app.use("/api/auth", authRouter)
app.use("/api/interview", interviewRouter)



module.exports = app