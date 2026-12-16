from pathlib import Path
s=Path('../../Kinesin-Paper.html').read_text()
css='''
.stage{margin:-3vw -2.7vw -1vw -1.3vw}
.stage canvas{aspect-ratio:1.24;cursor:grab;touch-action:pan-y}
.stage canvas:active{cursor:grabbing}
.stage .classic,.stage .tools,.stage.fallback .model,.stage.fallback .loading,.stage.ready .loading{display:none}
.stage.fallback .classic{display:block}
.stage .loading{position:absolute;top:48%;width:100%;text-align:center;font-style:italic}
.stage.ready .tools{display:flex;align-items:center;justify-content:center;gap:9px}
.stage figcaption{margin:0 0 8px;font-size:17px}
.tools button{height:38px;justify-content:center}
.tools svg{width:17px}
.tools input{width:34%;height:24px;accent-color:var(--rust);cursor:pointer}
#play.paused .pause,#play:not(.paused) .start{display:none}
#zoom{width:75px}
#scan{width:70px;justify-content:flex-start}
.tools input{width:min(31%,175px)}
@media(max-width:500px){.stage.ready .tools{gap:3px}.tools input{width:26%}#scan{width:60px}#zoom{width:65px}}
@media(max-width:800px){.stage{margin:15px -4vw 0}.stage figcaption{font-size:15px}}
'''
s=s.replace('</style>',css+'</style>')
a=s.index('<figure>');b=s.index('</figure>')
fallback=s[a+8:b]
hero='''<figure class="stage">
<div class="model">
<canvas tabindex="0" aria-label="3D simulation of a robot moving a plate to a reader. Drag or use the arrow keys to rotate."></canvas>
<div class="loading">Loading the model…</div>
<figcaption><span>Fig. 1</span> Plate transfer simulation</figcaption>
<div class="tools">
<button id="play" aria-label="Pause animation">
<svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path class="pause" d="M4 3h4v14H4zm8 0h4v14h-4z"/><path class="start" d="M4 2 18 10 4 18Z"/></svg>
</button>
<input type="range" min="0" max="20" step=".01" value="0" aria-label="Animation position">
<button id="replay" aria-label="Replay animation"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 3v5h5M3 8a7.4 7.4 0 1 1 .4 6"/></svg></button>
<button id="zoom">Close-up</button><button id="scan">Scan</button>
</div>
</div>
<div class="classic">'''+fallback+'''</div>'''
s=s[:a]+hero+s[b:]
s=s.replace("document.querySelector('canvas')","document.querySelector('.classic canvas')").replace("document.querySelector('button')","document.querySelector('.classic button')")
s=s.replace('</body>', '<script>'+Path('motion.min.js').read_text()+'</script>\n<!-- '+Path('../licenses.txt').read_text()+' -->\n</body>')
Path('../../Kinesin-Paper-Motion.html').write_text(s)
