const amqp = require("amqplib");

const RABBITMQ_URL = "amqp://localhost";
const QUEUE_NAME = "order_queue";

async function consume() {
    const connection = await amqp.connect(RABBITMQ_URL);
    const channel = await connection.createChannel();

    await channel.assertQueue(QUEUE_NAME);

    console.log("Waiting for messages...");

    channel.consume(QUEUE_NAME, (msg) => {
        if (msg) {
            console.log("Received:", msg.content.toString());
            channel.ack(msg);
        }
    });
}

consume();
