const apiUrl = "http://localhost:5000";
const merchantId = "69a93a6aefc91b3ae4558152"; // NAVEEN MERCHANT

async function testApi() {
  try {
    const eventsRes = await fetch(`${apiUrl}/api/events/merchant/${merchantId}`);
    const eventsData = await eventsRes.json();
    console.log("Events response length:", eventsData.length);
    console.log("Events data type:", typeof eventsData);
    console.log("Events data is array:", Array.isArray(eventsData));
    if (eventsData.length > 0) {
      console.log("First event:", eventsData[0].title);
    }

    const servicesRes = await fetch(`${apiUrl}/api/services/merchant/${merchantId}`);
    const servicesData = await servicesRes.json();
    console.log("\nServices response length:", servicesData.length);
    console.log("Services data type:", typeof servicesData);
    console.log("Services data is array:", Array.isArray(servicesData));
    if (servicesData.length > 0) {
      console.log("First service:", servicesData[0].name);
    }
  } catch (error) {
    console.error("Error:", error.message);
  }
}

testApi();
