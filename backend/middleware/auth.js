
// filepath: /d:/code/APP/server/middleware/auth.js
import jwt from 'jsonwebtoken';

const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        if (!authHeader?.startsWith("Bearer ")) {
            return res.status(401).json({ message: "Authentication required" });
        }
        const token = authHeader.slice(7).trim();
        const decoded = jwt.verify(token, process.env.JWT_KEY)
        req.userId = decoded.id;
        next()
    } catch (err) {
        return res.status(401).json({ message: "Invalid or expired token" });
    }
}

export default verifyToken;