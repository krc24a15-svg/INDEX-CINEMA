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

function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

async function debug() {
    console.log(`SEARCH QUERY: ${QUERY}`);
    // Use encodeURIComponent
    const q = encodeURIComponent(QUERY);
    const searchUrl = `${BASE_URL}/search/multi?api_key=${API_KEY}&language=ja-JP&query=${q}`;

    try {
        const searchData = await fetchJson(searchUrl);
        console.log(`Total Results: ${searchData.total_results}`);

        if (searchData.results) {
            for (const item of searchData.results) {
                console.log(`--------------------------------------------------`);
                console.log(`Type: ${item.media_type}`);
                console.log(`ID: ${item.id}`);
                // Use JSON.stringify to visualize unicode safely if needed, or just print
                console.log(`Name/Title: ${item.name || item.title}`);
                console.log(`Popularity: ${item.popularity}`);

                if (item.media_type === 'person') {
                    console.log(`>> Fetching credits for Person ID: ${item.id} (${item.name})`);
                    await wait(200); // polite wait
                    const creditsUrl = `${BASE_URL}/person/${item.id}/movie_credits?api_key=${API_KEY}&language=ja-JP`;
                    const credits = await fetchJson(creditsUrl);

                    // Check Cast
                    if (credits.cast) {
                        const op = credits.cast.find(m => m.title && (m.title.includes("ONE PIECE") || m.title.includes("ワンピース")));
                        if (op) {
                            console.log(`   [CAST] FOUND ONE PIECE MOVIE! -> ${op.title} (Character: ${op.character})`);
                        }
                    }

                    // Check Crew
                    if (credits.crew) {
                        const op = credits.crew.find(m => m.title && (m.title.includes("ONE PIECE") || m.title.includes("ワンピース")));
                        if (op) {
                            console.log(`   [CREW] FOUND ONE PIECE MOVIE! -> ${op.title} (Job: ${op.job})`);
                        }
                    }
                }
            }
        }
    } catch (e) {
        console.error("Error:", e.message);
    }
}

debug();
