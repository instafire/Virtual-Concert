const fs = require('fs'),
  path = require('path'),
  { chromium } = require('playwright-core')
const app = fs.readFileSync('build.cjs', 'utf8').split('const js =')[0]
const script = `
import * as T from 'three'
import {loadFaces,roster,person} from './src/cast.js'
import {loadWardrobe} from './src/wardrobe.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {cast} from './src/motion.js'
import {score,defaults} from './src/score.js'
async function run(){
 await Promise.all([loadFaces(MEDIA),loadWardrobe(MEDIA),document.fonts.load('48px Anton'),document.fonts.load('700 14px Inter')])
 const scene=new T.Scene(),gl=new T.WebGLRenderer({preserveDrawingBuffer:true,antialias:true}),cam=new T.PerspectiveCamera(26,1,.025,90)
 document.body.appendChild(gl.domElement)
 gl.toneMapping=T.ACESFilmicToneMapping
 const env = new RoomEnvironment()
 const pmrem = new T.PMREMGenerator(gl)
 scene.environment = pmrem.fromScene(env, 0.038).texture
 scene.environmentIntensity = .29
 scene.background=new T.Color(0x1b1b23)
 const light=(n,i,x,y,z)=>{const l=new T.DirectionalLight(n,i);l.position.set(x,y,z);scene.add(l)}
 light(0xffeedf,2.13,-3,4,4)
 light(0xcbe4ff,.94,4,.7,3)
 light(0xb6cdfd,4.9,3,3,-3)
 light(0xffcf96,3,-3,.4,-3)
 scene.add(new T.HemisphereLight(0xd6efff,0xc0b4ae,.37))
 const people=cast(scene)
 window.shot=(i,mode,theta=.186,t=.52,fit=0)=>{
 const full=['body','base','second','third'].includes(mode),half=mode==='half'
 const size=full?736:half?660:480
 gl.setSize(full?395:size,size)
 cam.aspect=full?395/size:1
 cam.updateProjectionMatrix()
 const [a,...crew]=people(t,i,score({...defaults(),dance:1},i),0,false,.5,0,-1,{still:true,fit})
 for(let b of crew)b.visible=false
 let torso=a.children[0],head=torso.children[0].children[0],P=head.getWorldPosition(new T.Vector3)
 if(!a.userData.still){
  for(let b of a.children)if(b.children?.some(m=>m.isMesh&&m.material?.vertexColors)&&b.position.y>1)b.visible=false
 }
 const X=a.position.x,Z=a.position.z
 const w=full?4.93:half?2.38:mode==='artist'?1.14:.916
 const x=full?X:P.x,y=full?.965:half?P.y-.248:mode==='artist'?P.y-.065:P.y-.036,z=full?Z:P.z-.035
 cam.position.set(x+Math.sin(theta)*w,y+(full?.1:.023),z+Math.cos(theta)*w)
 cam.lookAt(x,y,z)
 scene.background=new T.Color(roster[i].accent).multiplyScalar(.066).addScalar(.012)
 gl.render(scene,cam)
 return gl.domElement.toDataURL('image/webp',.94).split(',')[1]
 }
 window.total=roster.length
}
run()`
eval(
  app +
    ';const code=buildSync({stdin:{contents:script,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text; fs.writeFileSync("review.html","<!doctype html><style>"+styles+"</style><body><script>const MEDIA="+JSON.stringify({...info,audio:null,battle:null,posters:null})+";"+code+"</script>")',
)
;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  try {
    const p = await browser.newPage()
    p.on('pageerror', (e) => console.log('err', e.stack?.slice(0, 730)))
    p.on('console', (m) => console.log(m.type(), m.text().slice(0, 1300)))
    await p.goto(require('url').pathToFileURL(path.resolve('review.html')).href)
    await p.waitForFunction(() => window.total, null, { timeout: 25000 })
    const length = await p.evaluate(() => total)
    for (let mode of process.argv.slice(2))
      for (let i = 0; i < length; i++) {
        const data = await p.evaluate(
          ([i, m]) =>
            shot(
              i,
              m,
              m === 'side' ? 0.91 : m === 'body' ? 0.24 : 0.195,
              0.52,
              m === 'alt' || m === 'second' ? 1 : m === 'third' ? 2 : 0,
            ),
          [i, mode],
        )
        fs.writeFileSync(mode + i + '.webp', Buffer.from(data, 'base64'))
      }
    console.log('Rendered', length)
  } finally {
    await browser.close()
  }
})()
