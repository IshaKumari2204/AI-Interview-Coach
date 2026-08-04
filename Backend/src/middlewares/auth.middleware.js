const jwt = require("jsonwebtoken") // bring in the jsonwebtoken library for creating and verifying JWTs
const tokenBlacklistModel = require("../models/blacklist.models") // bring in the token blacklist model from blacklist.models.js

// middleware function to authenticate user using JWT
async function authUser(req, res, next) {
    const token = req.cookies.token // get the token from the cookies

    if (!token) {
        return res.status(401).json({ message: "No token provided" })
    }
    if (await tokenBlacklistModel.findOne({ token })) { // check if the token is blacklisted
        return res.status(401).json({ message: "Token is blacklisted" })
    }
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => { // verify the token using the secret key
        if (err) {
            return res.status(401).json({ message: "Invalid token" })
        }

        req.user = decoded // store the user ID in the request object for later use
        next() // call the next middleware or route handler
    })
}

module.exports = {authUser} // export the authUser middleware function for use in other files