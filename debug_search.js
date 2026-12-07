const https = require('https');

const API_KEY = "REMOVED_API_KEY";
const BASE_URL = "https://api.themoviedb.org/3";
const QUERY = "新海誠";

function fetchJson(url) {
    return new Promise((resolve, reject) => {
        https.get(url, (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(JSON.parse(data)));
        }).on('error', reject);
    });
}

async function debug() {
    console.log(`Searching for: ${QUERY}`);
    const searchUrl = `${BASE_URL}/search/multi?api_key=${API_KEY}&language=ja-JP&query=${encodeURIComponent(QUERY)}`;
    const searchData = await fetchJson(searchUrl);

    console.log("Search Results (Top 3):");
    if (searchData.results) {
        for (const item of searchData.results.slice(0, 3)) {
            console.log(`- Type: ${item.media_type}, Name/Title: ${item.name || item.title}, ID: ${item.id}`);

            if (item.media_type === 'person') {
                console.log(`  Fetching credits for Person ID: ${item.id}...`);
                const creditsUrl = `${BASE_URL}/person/${item.id}/movie_credits?api_key=${API_KEY}&language=ja-JP`;
                const creditsData = await fetchJson(creditsUrl);

                // Check for ONE PIECE FILM RED
                const op = [...(creditsData.cast || []), ...(creditsData.crew || [])].find(m => m.title && m.title.includes("ONE PIECE"));

                if (op) {
                    console.log(`  !!! FOUND ONE PIECE MOVIE IN CREDITS !!!`);
                    console.log(`  Title: ${op.title}`);
                    console.log(`  Job/Character: ${op.job || op.character}`);
                    console.log(`  Department: ${op.department || 'Acting'}`);
                } else {
                    console.log("  No ONE PIECE movie found in credits.");
                }

                // List top 5 cast
                if (creditsData.cast && creditsData.cast.length > 0) {
                    console.log("  Top 5 Cast Credits:");
                    creditsData.cast.slice(0, 5).forEach(c => console.log(`    - ${c.title} (${c.character})`));
                }
            }
        }
    } else {
        console.log("No results found.");
    }
}

debug();
