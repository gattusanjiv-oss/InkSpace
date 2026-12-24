const jwt = require("jsonwebtoken");

function requireAuth(req, res, next) {
    const authorization = req.get("authorization") || "";
    const [scheme, token] = authorization.split(" ");

    if (scheme !== "Bearer" || !token) {
        return res.status(401).json({ message: "Sign in to access this resource." });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (typeof payload.sub !== "string") {
            return res.status(401).json({ message: "Invalid or expired token." });
        }
        req.userId = payload.sub;
        next();
    } catch {
        res.status(401).json({ message: "Invalid or expired token." });
    }
}

module.exports = requireAuth;
