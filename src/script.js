import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import * as dat from 'lil-gui'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

const gltfLoader = new GLTFLoader()
const gui = new dat.GUI()

// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

// Floor
const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(10, 10),
    new THREE.MeshStandardMaterial({
        color: '#444444',
        metalness: 0,
        roughness: 0.5
    })
)
floor.receiveShadow = true
floor.rotation.x = - Math.PI * 0.5
scene.add(floor)

// Lights
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8)
scene.add(ambientLight)

const directionalLight = new THREE.DirectionalLight(0xffffff, 0.6)
directionalLight.castShadow = true
directionalLight.shadow.mapSize.set(1024, 1024)
directionalLight.shadow.camera.far = 15
directionalLight.shadow.camera.left = - 7
directionalLight.shadow.camera.top = 7
directionalLight.shadow.camera.right = 7
directionalLight.shadow.camera.bottom = - 7
directionalLight.position.set(5, 5, 5)
scene.add(directionalLight)

// Sizes
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

// Camera
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 100)
camera.position.set(0, 2, 6)
scene.add(camera)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.target.set(0, 0.75, 0)
controls.enableDamping = true

// Renderer
const renderer = new THREE.WebGLRenderer({
    canvas: canvas
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

// Duck
gltfLoader.load(
'/models/Duck/glTF/Duck.gltf',
(gltf) => {
    gltf.scene.scale.set(1, 1, 1)
    gltf.scene.position.set(0, -0.1, 0)
    gltf.scene.rotation.y = Math.PI * -0.5
    scene.add(gltf.scene)
})

// FlightHelmet
gltfLoader.load(
'/models/FlightHelmet/glTF/FlightHelmet.gltf',
(gltf) => {
    gltf.scene.scale.set(2, 2, 2)
    gltf.scene.position.set(2, 0, 0)
    scene.add(gltf.scene)
})

// Fox
let mixer = null;
let foxScene = null; 
let currentAction = 'idle'; 
let isMoving = false;
const speed = 0.05; 
gltfLoader.load(
    '/models/Fox/glTF/Fox.gltf',
    (gltf) => {
        foxScene = gltf.scene;

        foxScene.scale.set(0.02, 0.02, 0.02);
        foxScene.position.set(-2, 0, 0);
        
        foxScene.traverse((child) => {
            if(child.isMesh) {
                child.castShadow = true;
            }
        });
        
        scene.add(foxScene);
        mixer = new THREE.AnimationMixer(foxScene);
        
        const idleAction = mixer.clipAction(gltf.animations[0]); 
        const runAction = mixer.clipAction(gltf.animations[1]);
        const walkAction = mixer.clipAction(gltf.animations[2]);
        idleAction.play(); 
        
        foxScene.actions = { idle: idleAction, run: runAction, walk: walkAction };
    }
);

//animation logic
const switchAnimation = (newActionName) => {
    if (newActionName !== currentAction && foxScene && foxScene.actions[newActionName]) {
        const newAction = foxScene.actions[newActionName];
        const oldAction = foxScene.actions[currentAction];

        oldAction.fadeOut(0.5); 
        newAction.reset().fadeIn(0.5).play();

        currentAction = newActionName;
    }
};
window.addEventListener('keydown', (event) => {
    if (event.key.toLowerCase() === 'w') {
        if (!isMoving) {
            isMoving = true;
            switchAnimation('run'); 
        }
    }
});

window.addEventListener('keyup', (event) => {
    if (event.key.toLowerCase() === 'w') {
        if (isMoving) {
            isMoving = false;
            switchAnimation('idle'); 
        }
    }
});

const clock = new THREE.Clock()
let previousTime = 0

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()
    const deltaTime = elapsedTime - previousTime
    previousTime = elapsedTime

    //Fox animation
    if(mixer){
        mixer.update(deltaTime)
    }
    
    // Fox Movement Logic
    if (foxScene && isMoving) {
        const distance = speed * deltaTime * 10; 
        foxScene.position.z += distance; 
    }


    // Update controls
    controls.update()

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()