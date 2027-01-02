"use strict";
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const journal = window.journal;
const icon = (name = "diagonal") => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
const days = new Intl.DateTimeFormat("en-GB", {day:"numeric", month:"short", year:"numeric",timeZone:"UTC"});
const text = value => String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const slug = item => encodeURIComponent(item.id);
const photo = item => window.editorImages?.[item.image] || 'assets/' + encodeURIComponent(item.image) + '.webp';
const paragraphs = value => value.split(/\n\s*\n/).map(part => '<p>'+text(part)+'</p>').join("");
function validURL(value) {
  try { return new URL(value).protocol === "https:" } catch { return false }
}
function external(name, url, cls="") {
  if (!validURL(url) && !/^(mailto:|sms:)/.test(url)) return "";
  return '<a class="'+cls+'" href="'+text(url)+'" target="_blank" rel="noopener noreferrer">'+text(name)+icon()+'</a>';
}
const social = [
  ["Email", journal.email ? "mailto:"+journal.email : ""],
  ["Text me", journal.text], ["Instagram",journal.instagram], ["GitHub",journal.github],
  ...journal.links.map(item => [item.title,item.url])
].map(([name,url]) => external(name,url)).join("");
all(".socials").forEach(area => area.innerHTML = social);
if (!social) $("footer .socials").innerHTML = '<a href="#connect">Write to me '+icon()+'</a>';
if (validURL(journal.github)) {
  $("#github").hidden = false;
  $("#github").href = journal.github;
}
$("#intro").textContent = journal.intro;
$("#bio").innerHTML = paragraphs(journal.bio);
$("#milestones").hidden = !journal.achievements.length;
$("#milestones div").innerHTML = journal.achievements.map(item =>
  '<p><span>'+text(item.year)+'</span><span>'+text(item.title)+'</span></p>').join("");

let posts = [], filter = "All", schedule;
function row(item, project=false) {
  const path = project ? "#project/" : "#post/";
  const target = project && item.category && !window.editorPreview ? "projects/"+slug(item)+"/index.html" : path+slug(item);
  const preview = item.body.trim().split(/\n+/).join(" ");
  const excerpt = preview.length>165 ? preview.slice(0,165).replace(/\s+\S*$/,"")+"…" : preview;
  return '<a class="row'+(project?' project':'')+'" href="'+target+'">'+
    '<div class="type">'+(project?text(item.status):'<time datetime="'+text(item.date)+'">'+days.format(new Date(item.date))+'</time> &nbsp; / &nbsp; '+text(item.type))+'</div>'+
    '<h3>'+text(item.title)+'</h3><p>'+text(project && item.headline ? item.headline : excerpt)+'</p>'+
    '<span class="more">'+(project?'View project':'Read')+icon("arrow")+'</span></a>';
}
$("#projects").innerHTML = journal.work.filter(item=>item.featured).map(item => row(item,true)).join("");
if (!journal.work.length) $("#projects").textContent="More work to come.";
function renderList(){
  $("#posts").innerHTML = posts.filter(item => filter==="All" || item.type === filter).map(item => row(item)).join("");
  all(".filters button").forEach(button => button.setAttribute("aria-pressed", button.textContent === filter));
}
function refresh(){
  clearTimeout(schedule);
  const now = Date.now();
  posts = journal.posts.filter(item => Date.parse(item.date)<=now).sort((a,b)=> Date.parse(b.date)-Date.parse(a.date));
  const next = Math.min(...journal.posts.map(item=>Date.parse(item.date)).filter(time=>time>now));
  if (isFinite(next)) schedule=setTimeout(refresh,Math.min(next-now+100,2147483647));
  $("#latest").innerHTML = posts.slice(0,3).map(item => row(item)).join("") || "<p>My first entry is on its way.</p>";
  $(".filters").replaceChildren();
  for (const name of new Set(["All",...posts.map(item => item.type)])){
    const button = document.createElement("button");
    button.textContent = name;
    button.onclick = () => {filter=name; renderList()};
    $(".filters").append(button);
  }
  renderList();
}
refresh();
document.addEventListener("visibilitychange", () => {if (!document.hidden) refresh()});
const dialog = $("dialog");
all('a[href="#connect"]').forEach(link => link.addEventListener("click",event=>{
  event.preventDefault();
  menu(false);
  dialog.showModal();
}));
$(".dismiss").onclick=()=>dialog.close();
dialog.addEventListener("click", event => {
  const r=dialog.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
});
function menu(open){
  $("nav").classList.toggle("open",open);
  $(".menu").setAttribute("aria-expanded",open);
}
$(".menu").onclick=()=>menu(!$("nav").classList.contains("open"));
document.addEventListener("keydown",e=>{if(e.key==="Escape")menu(false)});
document.addEventListener("click",event=>{if (!event.target.closest(".menu")) menu(false)});
function page(id, section) {
  for(const view of ["home","archive","reader"]) $("#"+view).hidden = view !== id;
  all("nav a").forEach(a=>a.hash==="#"+section ? a.setAttribute("aria-current","page") : a.removeAttribute("aria-current"));
}
function route(initial=false,hash=location.hash){
  const [type,id] = hash.slice(1).split("/");
  const isWork = type==="project";
  const item = (isWork?journal.work:posts).find(entry=>slug(entry)===id);
  document.title = "just me.";
  const wasHome = !$("#home").hidden;
  if (type==="archive"){
    page("archive","writing");
    document.title="All writing · just me.";
  } else if (item && (isWork || type==="post")) {
    const backLink = isWork ? "#work" : "#archive";
    const label = isWork ? "My work" : "All writing";
    const info = isWork ? text(item.status) : text(item.type)+" &nbsp;·&nbsp; "+days.format(new Date(item.date));
    $("#reader").innerHTML = '<a class="more back" href="'+backLink+'">'+icon("arrow")+label+'</a>'+
      '<h1>'+text(item.title)+'</h1><p class="meta">'+info+'</p><img class="detail-img" src="'+photo(item)+'" alt="">'+
      '<div class="prose">'+paragraphs(item.body)+'</div><div class="end">'+
      (validURL(item.url)?external(item.url.includes("github.com/")?"View on GitHub":"View project",item.url,"more"):"")+
      '<a class="more" href="#connect">Write to me '+icon()+'</a></div>';
    document.title = item.title+" · just me.";
    page("reader",isWork?"work":"writing");
  } else {
    const section = ["writing","about","work"].includes(type)?type:"home";
    page("home",section);
    $("#"+section).scrollIntoView({behavior:!initial && wasHome?"auto":"instant"});
    return;
  }
  window.scrollTo({top:0,behavior:"instant"});
}
// Keep links inside the sandboxed editor frame without navigating to a new blob URL.
if (window.editorPreview) {
  document.addEventListener("click",event=>{
    const anchor=event.target.closest('a[href^="#"]');
    if (!anchor || event.defaultPrevented) return;
    event.preventDefault();
    route(false,anchor.getAttribute("href"));
  });
}
window.addEventListener("hashchange",()=>route());
if (location.hash) route(true);
all('nav a,.mark,.top,.actions a').forEach(link=>link.addEventListener("click",()=>{
  if (link.hash===location.hash) route();
}));
const form=$("form"), statusText=$("[role=status]");
form.onsubmit=async event=>{
  event.preventDefault();
  if (window.editorPreview) {statusText.textContent="Messaging is disabled in the editor.";return}
  const data=new URLSearchParams(new FormData(form));
  if (!data.get("message").trim()) {statusText.textContent="Write a message first.";return}
  const send=$("form button");
  send.disabled=true;
  statusText.textContent="Sending…";
  try {
    if (location.protocol==="file:") throw Error();
    const res=await fetch("./",{method:"POST",body:data});
    if (!res.ok) throw Error();
    statusText.textContent="Thanks for writing. Your message was sent.";
    form.reset();
  } catch {
    if(journal.email){
      const mail="mailto:"+journal.email+"?subject=Hello&body="+encodeURIComponent(data.get("message"));
      statusText.innerHTML='The form is offline. <a style="text-decoration:underline" href="'+text(mail)+'">Send via your email app</a>.';
    } else statusText.textContent="Messages are unavailable on this host. Your text is still here to copy.";
  } finally {send.disabled=false}
};

// Two bands of slowly varying filtered noise, started only by an explicit gesture.
let wind;
function makeWind(){
  const ctx = new AudioContext();
  const noise=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate);
  const samples=noise.getChannelData(0);
  for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1;
  for(const [rate,hz,volume] of [[.093,390,.43],[.16,1180,.13]]){
    const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    const lfo=ctx.createOscillator(),range=ctx.createGain();
    source.buffer=noise;source.loop=true;
    filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=.82;
    gain.gain.value=volume;lfo.frequency.value=rate;range.gain.value=hz*.45;
    lfo.connect(range).connect(filter.frequency);
    source.connect(filter).connect(gain).connect(ctx.destination);
    source.start(0,rate*8);lfo.start();
  }
  return ctx;
}
const sound=$("#sound");
if (!window.AudioContext) sound.hidden=true;
sound.onclick=async ()=>{
  const turnOn=sound.getAttribute("aria-pressed")==="false";
  wind ||= makeWind();
  await (turnOn?wind.resume():wind.suspend());
  sound.setAttribute("aria-pressed",turnOn);
  sound.lastElementChild.textContent=turnOn?"Sound on":"Sound off";
};

// A field of distant points and a rotating cloud of fine, folded strands.
function createSky() {
  const sky=$("#sky"), ctx=sky.getContext("2d");
  const canvas=$("#sculpture canvas"), surface=canvas.getContext("2d");
  const toggle=$("#motion"), reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const {sin,cos,PI}=Math;
  let seed=302;
  function random(){seed=seed*16807%2147483647;return seed/2147483647}
  const stars=Array.from({length:190},()=>[random(),random(),random(),random()*6.28]);
  let frame,size,buffer,active=true,running=!reduced.matches,elapsed=0,last=0;
  let goalX=0,goalY=0,tiltX=0,tiltY=0,shape=0,transition=1;
  const count=66000;
  const brightness=new Float32Array(count);
  const forms=Array.from({length:3},()=>new Float32Array(count*3));
  for (let i=0;i<count;i++) {
    const u=random()*2*PI, v=2*PI*(Math.floor(random()*120)/120);
    const scatter=.002+random()**7*.18;
    const j=()=>scatter*(random()+random()+random()-1.5);
    const a=v+u*2+.44*sin(3*u+v);
    const minor=.24+.08*cos(3*u+.2)+.045*sin(5*v+2*u);
    const radius=.61+minor*cos(a)+.07*sin(3*u)+j();
    forms[1].set([radius*cos(u),radius*sin(u),minor*sin(a)+.29*sin(2*u+.9)+j()],i*3);
    const lat=Math.asin(random()*2-1),r=.75+.04*sin(u*6+7*lat)+j();
    forms[2].set([r*cos(lat)*cos(u),r*cos(lat)*sin(u),r*sin(lat)],i*3);
    const b=2*u, twist=v+4*u, tube=.127+.015*sin(5*v);
    const rope=.55+.255*cos(3*u)+tube*cos(twist)+j();
    forms[0].set([rope*cos(b),rope*sin(b),.33*sin(3*u)+tube*sin(twist)+j()],i*3);
    brightness[i]=(.4+random()**5*2.1)*(.68+.32*cos(v*3))*(1-2*scatter);
  }
  const start=forms[0].slice();
  function resize(){
    const scale=Math.min(devicePixelRatio,2);
    sky.width=innerWidth*scale;sky.height=innerHeight*scale;
    ctx.setTransform(scale,0,0,scale,0,0);
    const width=canvas.getBoundingClientRect().width;
    if (width>0) {
      size=Math.min(1240,Math.round(width*Math.max(1.5,scale)));
      canvas.width=canvas.height=size;
      buffer=surface.createImageData(size,size);
    }
    draw();
  }
  function drawSky(){
    ctx.clearRect(0,0,innerWidth,innerHeight);
    const n=Math.min(stars.length,Math.ceil(innerHeight*innerWidth/13600));
    const xy=[];
    for(let i=0;i<n;i++){
      const [x,y,f,p]=stars[i];
      const px=x*innerWidth+cos(elapsed*.09+p)*16+tiltX*28*f;
      const py=y*innerHeight+sin(elapsed*.07+p)*16+tiltY*28*f;
      ctx.fillStyle='rgba(255,255,255,'+(.12+.44*f*f+.08*cos(elapsed+p))+')';
      ctx.beginPath();ctx.arc(px,py,.35+f*.92,0,2*PI);ctx.fill();
      for(const [X,Y] of xy) {
        const d=(px-X)**2+(py-Y)**2;
        if(d>12500)continue;
        ctx.strokeStyle='rgba(255,255,255,'+(.085*(1-d/12500))+')';
        ctx.lineWidth=.7;
        ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(X,Y);ctx.stroke();
      }
      xy.push([px,py]);
    }
  }
  function draw(){
    drawSky();
    if(!active || !buffer || $("#home").hidden) return;
    const pixels=buffer.data;
    pixels.fill(0);
    const yaw=elapsed*.084+tiltX, pitch=.7+sin(elapsed*.23)*.21+tiltY;
    const cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch);
    const angle=-.47+elapsed*.026,ca=cos(angle),sa=sin(angle);
    const points=forms[shape],t=transition*transition*(3-2*transition);
    const gain=224*(size/930)**1.72;
    for(let i=0,k=0;i<count;i++,k+=3){
      const x=start[k]*(1-t)+points[k]*t;
      const y=start[k+1]*(1-t)+points[k+1]*t;
      const z=start[k+2]*(1-t)+points[k+2]*t;
      const ax=x*cy-y*sy,ay=x*sy+y*cy;
      const by=ay*cx-z*sx,depth=ay*sx+z*cx;
      const scale=size*.46/(1-depth*.13);
      const px=(ax*ca-by*sa)*scale+size*.5,py=(ax*sa+by*ca)*scale+size*.5;
      const X=px|0,Y=py|0;
      if(X<=0||Y<=0||X>=size-1||Y>=size-1)continue;
      const weight=gain*brightness[i]*(1+depth*1.26);
      const u=px-X,v=py-Y;
      let a=4*(X+size*Y)+3;
      pixels[a]+=weight*(1-u)*(1-v);pixels[a+4]+=weight*u*(1-v);
      a+=size*4;
      pixels[a]+=weight*(1-u)*v;pixels[a+4]+=weight*u*v;
    }
    surface.putImageData(buffer,0,0);
  }
  function tick(now){
    frame=0;
    if(document.hidden||(!running && transition===1))return;
    frame=requestAnimationFrame(tick);
    const delta=now-last;
    if(delta<(active?32:65))return;
    last=now;
    const dt=Math.min(.06,delta*.001);
    if(running)elapsed+=dt;
    tiltX+=(goalX-tiltX)*dt*4;
    tiltY+=(goalY-tiltY)*dt*4;
    transition=Math.min(1,transition+dt*1.1);
    draw();
  }
  function play(){
    if(!frame)frame=requestAnimationFrame(tick);
    const label=running?"Pause motion":"Play motion";
    toggle.title=label;toggle.setAttribute("aria-label",label);
    toggle.innerHTML='<svg viewBox="0 0 24 24">'+(running?'<path d="M8 5v14M16 5v14"/>':'<path fill="currentColor" stroke="none" d="M6 4v16l14-8Z"/>')+'</svg>';
  }
  function change(){
    const t=transition*transition*(3-2*transition);
    for(let i=0;i<start.length;i++)start[i]+=(forms[shape][i]-start[i])*t;
    shape=(shape+1)%forms.length;
    transition=running?0:1;
    draw();play();
  }
  $("#nextShape").onclick=$("#sculpture").onclick=change;
  toggle.onclick=()=>{running=!running;if(!running)transition=1;draw();play()};
  reduced.onchange=()=>{running=!reduced.matches;transition=1;draw();play()};
  addEventListener("pointermove",e=>{
    if(e.pointerType==="touch"||!running)return;
    goalX=(e.clientX/innerWidth-.5)*.65;
    goalY=(e.clientY/innerHeight-.5)*.6;
  });
  document.addEventListener("visibilitychange",play);
  new IntersectionObserver(entries=>{
    active=entries[0].isIntersecting;
    if(active)resize();
  }).observe(canvas);
  addEventListener("resize",resize);
  resize();play();
}
createSky();
