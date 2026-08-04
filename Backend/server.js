// entry point of the backend server
require("dotenv").config() // Load environment variables from .env file
const app = require("./src/app") // go to app.js return what is exported and store it in app variable
const connectToDB = require("./src/config/database")  // Import the database connection function

connectToDB()

// express server lives on port 3000
app.listen(3000, () => {
    console.log("Server is running on port 3000")
})