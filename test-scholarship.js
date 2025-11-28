const axios = require('axios');

async function testScholarshipAPI() {
  try {
    // Create a scholarship
    const scholarshipData = {
      name: "National Scholarship",
      description: "A national level scholarship for meritorious students",
      amount: "₹50000",
      state: "All India",
      category: "Education",
      branch: ["Engineering", "Medical"],
      type: "Merit",
      eligibility: "Minimum 85% marks in 12th standard",
      documents_required: ["Mark sheet", "ID proof", "Income certificate"],
      application_link: "https://example.com/apply",
      deadline: "2025-12-31T23:59:59Z"
    };

    console.log("Creating scholarship...");
    const response = await axios.post('http://localhost:3001/api/scholarships', scholarshipData);
    console.log("Scholarship created:", response.data);

    // Get all scholarships
    console.log("\nFetching scholarships...");
    const scholarshipsResponse = await axios.get('http://localhost:3001/api/scholarships');
    console.log("Scholarships found:", scholarshipsResponse.data);

  } catch (error) {
    console.error("Error:", error.response ? error.response.data : error.message);
  }
}

testScholarshipAPI();