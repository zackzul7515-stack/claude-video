# Allstar Pendikir – cartoon football film (1080x1920, 30 fps, 70.2 s)

`chars.js` players (looks, poses, IK) · `world.js` stadium · `trophy.js` cup and fireworks · `film.js` shots · `audio.py` soundtrack · `render.mjs` frame renderer.

Needs `assets/logo.png` (made by `cutlogo.py`) and `assets/p1.jpg`–`p16.jpg` (posters, order as in `PLAYERS`), which are not in git.

    npm install && python3 audio.py
    node render.mjs stills 5,24,28     # quick look, out/s_*.jpg
    node render.mjs video 4            # frames to out/f (delete stale frames first)
    python3 stadium.py                  # needs the commentary in out/vo2.wav
    sh encode.sh NAME
