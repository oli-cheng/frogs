# Frogs

[Play Frogs in your browser](https://oli-cheng.github.io/frogs/) — change the tempo to see how the pond moves.

Frogs jump between lily pads on the beat. An independent WebGL 2 scene from Oli Cheng’s Gumdrop Visualizer.
Run `python3 -m http.server 8080` in this folder and open http://localhost:8080. The demo generates a pulse at the selected tempo. No audio permission or Spotify account is needed.
Import `vertex` and `fragment` from scene.js, compile them in a WebGL 2 context and draw a fullscreen triangle with a two-component position attribute. See demo.js for the full host implementation.
Pass drawing-buffer pixels to u_resolution and elapsed seconds to u_time. u_beatPhase runs from zero to one per beat. u_syncConfidence blends free-running motion (0) into beat synchronization (1). Energy, brightness, section intensity, beat and onset are normalized 0–1. Primary and secondary are RGB vectors in 0–1. WebGL optimizes out unused uniforms.
Source and example are MIT licensed. The suggested npm name has not been registered.
