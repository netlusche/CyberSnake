<?php
// Simple API for Retro Highscore System (SQLite + PHP)
// Adapted for CyberSnake

header('Content-Type: application/json');

// Define database file path
$dbFile = __DIR__ . '/database.sqlite';

try {
    // Connect to SQLite database
    $pdo = new PDO('sqlite:' . $dbFile);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Create table if it doesn't exist
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS highscores (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            score INTEGER NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        );
        CREATE INDEX IF NOT EXISTS idx_scores ON highscores(score DESC);
    ");

    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        // Fetch Top 10 Highscores
        $stmt = $pdo->query("SELECT name, score, created_at FROM highscores ORDER BY score DESC, created_at ASC LIMIT 10");
        $scores = $stmt->fetchAll(PDO::FETCH_ASSOC);

        $rank = 1;
        foreach ($scores as &$s) {
            $s['rank'] = $rank++;
            $s['score'] = (int)$s['score'];
        }

        if (empty($scores)) {
            // Default dummy data for arcade feel
            $scores = [
                ['rank' => 1, 'name' => 'NEO', 'score' => 1500],
                ['rank' => 2, 'name' => 'VXR', 'score' => 1000],
                ['rank' => 3, 'name' => 'SYS', 'score' => 500]
            ];
        }

        echo json_encode($scores);
        exit;
    }

    if ($method === 'POST') {
        $input = json_decode(file_get_contents('php://input'), true);

        if (!isset($input['name']) || !isset($input['score'])) {
            http_response_code(400);
            echo json_encode(['error' => 'Missing name or score']);
            exit;
        }

        // Clean user input
        $name = strtoupper(trim($input['name']));
        $name = preg_replace('/[^A-Z0-9 ]/', '', $name); 
        $name = substr($name, 0, 10); 
        $score = (int)$input['score'];

        if (empty($name) || $score < 0) {
            http_response_code(400);
            echo json_encode(['error' => 'Invalid name or score']);
            exit;
        }

        $stmt = $pdo->query("SELECT COUNT(*) FROM highscores");
        $count = (int)$stmt->fetchColumn();

        if ($count >= 10) {
            $stmt = $pdo->query("SELECT MIN(score) FROM (SELECT score FROM highscores ORDER BY score DESC LIMIT 10)");
            $lowestTop10Score = (int)$stmt->fetchColumn();

            if ($score <= $lowestTop10Score) {
                http_response_code(400);
                echo json_encode(['error' => 'Score too low for Top 10']);
                exit;
            }
        }

        // Insert
        $stmt = $pdo->prepare("INSERT INTO highscores (name, score) VALUES (:name, :score)");
        $stmt->execute(['name' => $name, 'score' => $score]);
        
        $pdo->exec("
            DELETE FROM highscores 
            WHERE id NOT IN (
                SELECT id FROM highscores ORDER BY score DESC LIMIT 100
            )
        ");

        http_response_code(201);
        echo json_encode(['success' => true]);
        exit;
    }

    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);

} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
}
?>
