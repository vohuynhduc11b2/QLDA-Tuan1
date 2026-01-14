const express = require("express");
const jwt = require("jsonwebtoken");
const amqp = require("amqplib");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());

const SECRET_KEY = "ACCESS_SECRET";
const REFRESH_SECRET = "REFRESH_SECRET";

const RABBITMQ_URL = "amqp://localhost";
const QUEUE_NAME = "order_queue";

// ===== LOGIN =====
app.post("/login", (req, res) => {
    const { username } = req.body;

    const accessToken = jwt.sign(
        { username },
        SECRET_KEY,
        { expiresIn: "1m" }
    );

    const refreshToken = jwt.sign(
        { username },
        REFRESH_SECRET,
        { expiresIn: "7d" }
    );

    res.json({ accessToken, refreshToken });
});

// ===== VERIFY TOKEN MIDDLEWARE =====
function verifyToken(req, res, next) {
    const authHeader = req.headers["authorization"];
    if (!authHeader) return res.sendStatus(401);

    const token = authHeader.split(" ")[1];

    jwt.verify(token, SECRET_KEY, (err, decoded) => {
        if (err) return res.sendStatus(403);
        req.user = decoded;
        next();
    });
}

// ===== PUSH EVENT =====
app.post("/send", verifyToken, async (req, res) => {
    const connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME);
    const message = JSON.stringify({
        user: req.user.username,
        action: "CREATE_ORDER",
        time: new Date()
    });

    channel.sendToQueue(QUEUE_NAME, Buffer.from(message));
    console.log("Sent:", message);

    res.json({ message: "Event sent to queue" });
});

app.listen(3000, () => {
    console.log("Service 1 running on port 3000");
});
