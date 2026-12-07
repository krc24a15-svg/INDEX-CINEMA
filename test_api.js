
const https = require('https');
const fs = require('fs');

const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";

// Dates
const today = new Date(); // 2026-01-23
const pastDate = new Date();
pastDate.setDate(today.getDate() - 45);
const futureDate = new Date();
futureDate.setDate(today.getDate() + 14);

const formatDate = (date) => {
    const y = date.getFullYear();
    const m = ('0' + (date.getMonth() + 1)).slice(-2);
    const d = ('0' + date.getDate()).slice(-2);
    return `${y}-${m}-${d}`;
};

const minDate = formatDate(pastDate);
const maxDate = formatDate(futureDate);

const path = `/3/discover/movie?api_key=${API_KEY}&language=ja-JP&page=1&sort_by=popularity.desc&include_adult=false&with_original_language=ja&region=JP&with_release_type=3|2&release_date.gte=${minDate}&release_date.lte=${maxDate}`;

console.log(`Requesting: ${path}`);

https.get("https://api.themoviedb.org" + path, (res) => {
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    res.on('end', () => {
        try {
            const json = JSON.parse(data);
            const validation = {
                statusCode: res.statusCode,
                totalResults: json.total_results,
                resultsCount: json.results ? json.results.length : 0,
                firstMovie: (json.results && json.results.length > 0) ? json.results[0].title : null,
                rawFirstResult: (json.results && json.results.length > 0) ? json.results[0] : null
            };
            fs.writeFileSync('result_check.json', JSON.stringify(validation, null, 2));
            console.log("Done.");
        } catch (e) {
            console.error("Error parsing JSON:", e);
            fs.writeFileSync('result_check.json', JSON.stringify({ error: e.message, raw: data }));
        }
    });
}).on("error", (err) => {
    console.error("Error: " + err.message);
    fs.writeFileSync('result_check.json', JSON.stringify({ error: err.message }));
});
