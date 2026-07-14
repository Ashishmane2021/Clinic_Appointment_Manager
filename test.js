const fetch = require("node-fetch"); // npm install node-fetch@2

async function testBooking() {
    const payload = {
        patient_id: 1,
        doctor_id: 1,
        schedule_id: 4,
        symptoms: "Chest pain",
        severity: "Moderate",
        notes: "Pain while walking",
        priority: "Medium",
        duration: "2-3 days",
        status: "Confirmed"
    };

    console.log("Sending payload:");
    console.log(JSON.stringify(payload, null, 2));

    try {
        const response = await fetch(
            "http://localhost:5678/webhook/book-appointment",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(payload)
            }
        );

        console.log("\nHTTP Status:", response.status);

        const text = await response.text();

        console.log("\nRaw Response:");
        console.log(text);

        try {
            const json = JSON.parse(text);

            console.log("\nParsed JSON:");
            console.dir(json, { depth: null });
        } catch (e) {
            console.log("\nResponse is not valid JSON.");
        }

    } catch (err) {
        console.error("\nRequest Failed:");
        console.error(err);
    }
}

testBooking();