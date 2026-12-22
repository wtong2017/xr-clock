import * as T from './vendor/three.module.min.js'

const canvas = document.querySelector('canvas')
const renderer = new T.WebGLRenderer({ canvas, alpha:true, antialias:true })
renderer.xr.enabled = true
renderer.xr.setReferenceSpaceType('local')
const scene = new T.Scene()
const camera = new T.PerspectiveCamera(48, 1, .05, 50)
const clock = new T.Group()
clock.position.z = -2.4
scene.add(clock, new T.HemisphereLight(0xffffff, 0x9cacc4, 1.65))
function light(x,y,z,power) {
  const source = new T.DirectionalLight(0xffffff,power)
  source.position.set(x,y,z)
  scene.add(source)
}
light(-3,5,4,2.3)
light(4,-2,1,1.5)

function resize() {
  if (renderer.xr.isPresenting) return
  camera.aspect = innerWidth / innerHeight
  camera.fov = T.MathUtils.radToDeg(2*Math.atan(1/(2.4*Math.min(.69,.85*camera.aspect))))
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  renderer.setSize(innerWidth,innerHeight,false)
}
window.addEventListener('resize',resize)
resize()

function mesh(parent,geometry,material,z) {
  const obj = new T.Mesh(geometry,material)
  obj.position.z = z
  parent.add(obj)
  return obj
}
const steel = new T.MeshStandardMaterial({color:0xc7d2db,metalness:.48,roughness:.31})
const navy = new T.MeshStandardMaterial({color:0x172633,metalness:.25,roughness:.42})
const ivory = new T.MeshBasicMaterial({color:0xfff6df})
const orange = new T.MeshBasicMaterial({color:0xff582d})
function disc(parent,r,h,z,mat) {
  const obj = mesh(parent,new T.CylinderGeometry(r,r,h,160),mat,z)
  obj.rotation.x = Math.PI/2
  return obj
}
function rim(r,t,z,mat) {
  mesh(clock,new T.TorusGeometry(r,t,24,192),mat,z)
}
disc(clock,.99,.21,-.105,navy)
disc(clock,1,.11,-.045,steel)
rim(.97,.034,.005,steel)
rim(.928,.018,.014,navy)
rim(.907,.005,.012,steel)

// Paint the stationary dial once, keeping all moving parts in 3D.
function dialTexture() {
  const face = document.createElement('canvas')
  face.width = face.height = 2048
  const ctx = face.getContext('2d')
  ctx.translate(1024,1024)
  const gradient = ctx.createRadialGradient(-250,-300,0,0,0,1024)
  gradient.addColorStop(0,'#253c50')
  gradient.addColorStop(.88,'#122231')
  gradient.addColorStop(1,'#050e17')
  ctx.fillStyle = gradient
  ctx.fillRect(-1024,-1024,2048,2048)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (let i=0;i<60;i++) {
    const angle = i*Math.PI/30
    ctx.save()
    ctx.rotate(angle)
    ctx.fillStyle = i%5 ? '#adc3d1' : '#fff6df'
    if (i%5) ctx.fillRect(-4,-969,8,39)
    else ctx.fillRect(-13,-969,26,88)
    ctx.restore()
    if (i%5===0) {
      ctx.font = 'bold 156px Arial, sans-serif'
      ctx.fillStyle = '#fff6df'
      ctx.fillText(i/5 || 12,Math.sin(angle)*737,-Math.cos(angle)*737+7)
    }
  }
  ctx.font = 'bold 44px Arial, sans-serif'
  ctx.fillStyle = '#dae7ed'
  ctx.fillText('M E R I D I A N',0,-354)
  ctx.fillStyle = '#ff693f'
  ctx.fillRect(-38,-307,76,8)
  const texture = new T.CanvasTexture(face)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = Math.min(8,renderer.capabilities.getMaxAnisotropy())
  return texture
}
mesh(clock,new T.CircleGeometry(.908,192),new T.MeshBasicMaterial({map:dialTexture()}),.011)

function hand(length,width,depth,mat,tail) {
  const group = new T.Group()
  group.position.z = depth
  clock.add(group)
  const bar = mesh(group,new T.BoxGeometry(width,length+tail,.014),mat,0)
  bar.position.y = (length-tail)/2
  const shadow = mesh(group,bar.geometry,new T.MeshBasicMaterial({color:0x020912}),-.012)
  shadow.position.set(.009,bar.position.y-.008,-.012)
  return group
}
const hour = hand(.48,.068,.04,ivory,.09)
const minute = hand(.765,.041,.068,ivory,.12)
const second = hand(.845,.013,.096,orange,.21)
mesh(second,new T.TorusGeometry(.043,.011,12,48),orange,0).position.y = -.253
disc(clock,.055,.026,.111,orange)
disc(clock,.024,.012,.13,navy)

let drag
function reset() { clock.rotation.set(0,0,0) }
function rotate(x,y) {
  clock.rotation.y += x
  clock.rotation.x = T.MathUtils.clamp(clock.rotation.x+y,-1.45,1.45)
}
canvas.onpointerdown = e => {
  canvas.setPointerCapture(e.pointerId)
  drag = e
}
canvas.onlostpointercapture = () => { drag = undefined }
canvas.onpointermove = e => {
  if (drag?.pointerId !== e.pointerId) return
  rotate((e.clientX-drag.clientX)*.008,(e.clientY-drag.clientY)*.008)
  drag = e
}
canvas.onkeydown = e => {
  const delta = {ArrowRight:[.1,0],ArrowLeft:[-.1,0],ArrowUp:[0,-.1],ArrowDown:[0,.1]}[e.key]
  if (delta) rotate(...delta)
}
document.querySelector('#reset').onclick = reset

const vr = document.querySelector('#vr')
const status = document.querySelector('#status')
const supported = await navigator.xr?.isSessionSupported('immersive-vr').catch(()=>false)
vr.disabled = false
vr.onclick = async () => {
  if (!supported) {
    status.textContent = 'Open this page in a WebXR browser with a VR headset to enter VR.'
    return
  }
  vr.disabled = true
  let session
  try {
    session = await navigator.xr.requestSession('immersive-vr')
    session.addEventListener('end',()=>{
      vr.disabled = false
      scene.background = null
      requestAnimationFrame(resize)
    },{once:true})
    await renderer.xr.setSession(session)
    reset()
    scene.background = new T.Color(0x263848)
    status.textContent = ''
  } catch (error) {
    status.textContent = 'Could not start VR. Check headset access and try again.'
    vr.disabled = false
    console.error(error)
    await session?.end().catch(()=>{})
  }
}

const digital = document.querySelector('time')
const date = document.querySelector('#date')
const calendar = new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric',year:'numeric'})
let last
renderer.setAnimationLoop(()=>{
  const now = new Date()
  const s = now.getSeconds()+now.getMilliseconds()/1000
  const m = now.getMinutes()+s/60
  const h = now.getHours()+m/60
  second.rotation.z = -s*Math.PI/30
  minute.rotation.z = -m*Math.PI/30
  hour.rotation.z = -h*Math.PI/6
  const stamp = Math.floor(now.getTime()/1000)
  if (stamp !== last) {
    digital.textContent = now.toTimeString().slice(0,8)
    date.textContent = calendar.format(now)
    last = stamp
  }
  renderer.render(scene,camera)
})
