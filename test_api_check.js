
const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";
const fs = require('fs');

async function check(name, url) {
    let result = { name, url, success: false, total_results: 0, first_movie: null };
    try {
        const res = await fetch(url);
        if (!res.ok) {
            result.error = res.status;
        } else {
            const data = await res.json();
            result.success = true;
            result.total_results = data.total_results;
            if (data.results && data.results.length > 0) {
                result.first_movie = data.results[0].title + " (" + data.results[0].release_date + ")";
            }
        }
    } catch (e) { result.error = e.toString(); }
    return result;
}

async function run() {
    const today = new Date("2026-01-26");
    const formatDate = (date) => `${date.getFullYear()}-${('0' + (date.getMonth() + 1)).slice(-2)}-${('0' + date.getDate()).slice(-2)}`;

    const pastDate = new Date(today);
    pastDate.setDate(today.getDate() - 45);
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + 14);

    const minDate = formatDate(pastDate);
    const maxDate = formatDate(futureDate);

    const inputs = [
        { name: '1. Current (JP+Type3|2+Ja)', url: `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&page=1&sort_by=popularity.desc&include_adult=false&region=JP&with_release_type=3%7C2&release_date.gte=${minDate}&release_date.lte=${maxDate}&with_original_language=ja` },
        { name: '2. NoReleaseType (JP+Ja)', url: `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&page=1&sort_by=popularity.desc&include_adult=false&region=JP&release_date.gte=${minDate}&release_date.lte=${maxDate}&with_original_language=ja` },
        { name: '3. World (JP+Type3|2+NotJa)', url: `${BASE_URL}/discover/movie?api_key=${API_KEY}&language=ja-JP&page=1&sort_by=popularity.desc&include_adult=false&region=JP&with_release_type=3%7C2&release_date.gte=${minDate}&release_date.lte=${maxDate}&without_original_language=ja` },
        { name: '4. Standard Endpoint', url: `${BASE_URL}/movie/now_playing?api_key=${API_KEY}&language=ja-JP&page=1&region=JP` }
    ];

    const results = [];
    for (const input of inputs) {
        results.push(await check(input.name, input.url));
    }

    fs.writeFileSync('c:\\xampp\\htdocs\\ShinkyuAnti2\\api_results.json', JSON.stringify(results, null, 2));
}

run();
