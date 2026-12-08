import {vertex, fragment} from './scene.js';

const canvas = document.querySelector('canvas');
const gl = canvas.getContext('webgl2');
function start() {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
  const uniforms = {};
  for (let i=0;i<gl.getProgramParameter(program,gl.ACTIVE_UNIFORMS);i++) {
    const {name} = gl.getActiveUniform(program,i);
    uniforms[name] = gl.getUniformLocation(program,name);
  }
  gl.uniform3f(uniforms.u_primary,.26,.83,.58);
  gl.uniform3f(uniforms.u_secondary,.87,.48,.79);
  const tempo = document.querySelector('#tempo');
  const play = document.querySelector('#play');
  let running = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seconds = 0, beats = 0, previous;
  function frame(now) {
    const dt = previous === undefined ? 0 : Math.min(.1,(now-previous)/1000);
    previous = now;
    if (running) { seconds += dt; beats += dt*Number(tempo.value)/60; }
    const width=Math.max(1,canvas.clientWidth), height=Math.max(1,canvas.clientHeight);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
    gl.viewport(0,0,width,height);
    gl.uniform2f(uniforms.u_resolution,width,height);
    const phase = beats%1, pulse = Math.exp(-5*phase);
    const values = {time:seconds,beatPhase:phase,syncConfidence:1,beat:pulse,onset:pulse,energy:.55,brightness:.65,section:.45,bar:(beats%4)/4,subdivision:(beats*2)%1};
    for(const [name,value] of Object.entries(values)) if(uniforms['u_'+name]) gl.uniform1f(uniforms['u_'+name],value);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(running) requestAnimationFrame(frame);
  }
  play.textContent=running?'Pause':'Play';
  play.onclick=()=>{running=!running;play.textContent=running?'Pause':'Play';if(running){previous=undefined;requestAnimationFrame(frame);}};
  tempo.oninput=()=>{document.querySelector('#bpm').value=tempo.value+' BPM';};
  requestAnimationFrame(frame);
}
try { if(!gl) throw Error('WebGL 2 is required to render this scene.'); start(); }
catch(error){document.querySelector('#status').textContent=error.message;document.querySelector('#play').disabled=true;}
