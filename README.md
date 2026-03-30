# CyberSnake

A neon cyberpunk retro arcade game built purely with HTML, CSS, JavaScript, and a lightweight PHP/SQLite backend. Fast-paced, synthwave aesthetics, and touch-responsive.

## Features

- **Retro Aesthetic**: Custom CSS styling with full CRT scanlines, neon gradients, and glitch effects inside a fully responsive interface.
- **Audio Engine**: Synthesized retro bleeps and wave tones generated entirely using the standard Web Audio API - zero external audio assets necessary.
- **Controls**:
  - Desktop: Pure keyboard controls leveraging `ArrowKeys` for steering and `Spacebar` for Pause.
  - Mobile: On-screen, cyber-themed D-Pad and an action button, ensuring the game feels like a modern mobile application thanks to `touch-action: none` rules.
- **Highscores Engine**: A PHP script acts as a simplified backend API, routing scores into a lightweight local `.sqlite` database. The frontend displays the top 10 players locally.
- **Gradual Pacing**: Custom speed modifiers ensure the snake starts off slow and smoothly accelerates for every cyber-core consumed.
- **Animated GUI**: Logo pulsing, rotating splash screens, and CSS animations all implemented without heavy UI libraries.

## Requirements

- A web server running **PHP** (for `api.php`) – perfect for cheap shared hosting packages (like Strato or cPanel).
- Write permissions enabled on the deployment folder to generate and modify `database.sqlite`.

## Setup
1. Upload the entire project directory to your web hosting environment via FTP or SSH.
2. Navigate to your domain (e.g. `https://your-domain.de/cybersnake`). 
3. Play!

## Development Local Test
You can test the game out locally over PHP's built-in tool:
```bash
# Navigate to project directory
cd CyberSnake

# Run a temporary lightweight Web Server via PHP
php -S localhost:8080
```
Open your browser to `http://localhost:8080/`. Note: On MacOS or Linux, PHP is typically included by default.

## License
Released under the **GNU General Public License (GPL) v3.0**. Review the enclosed `LICENSE` document for details.
