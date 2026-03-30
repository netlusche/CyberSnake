// Minimalistic API Client for Highscore System
const API_URL = 'api.php';

async function fetchHighscores() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const data = await response.json();
        return Array.isArray(data) ? data : [];
    } catch (error) {
        console.error("Could not fetch highscores:", error);
        return [];
    }
}

async function saveHighscore(name, score) {
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ name, score })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || `HTTP error! status: ${response.status}`);
        }
        
        return { success: true, data };
    } catch (error) {
        console.error("Could not save highscore:", error);
        return { success: false, error: error.message };
    }
}
