// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
//https://arborjs.org/docs/barnes-hut

//this will be used for canvas size
let canvW = window.innerWidth - 30;
let canvH = window.innerHeight - 50;

//get canvas
let mainCanvas = document.getElementById("mainMemoryCanvas");

//set canvas to full window
mainCanvas.width = canvW;
mainCanvas.height = canvH;

//get canvas context to write
const canvasCtx = mainCanvas.getContext("2d");

// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// insert the first set of particles into the quadtree
const particleSize = 2;
let totalParticles = 200;
let particlesPosOffset = 10;
let particlesArr = [];
//--- insert first particles
for (let i = 0; i < totalParticles; i++) {
  let rp = getRandomPosition(0, canvW - particlesPosOffset, canvH - particlesPosOffset, 0);
  let p = new Point(rp.x, rp.y, 1, "A", particleSize);
  particlesArr.push(p);
}

// --------------------------------------------------
// --------------------------------------------------
//QQQ DEBUG drawings
// Draw quadtree boundaries and points for debug purposes
// qTree.draw(canvasCtx);

// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// insert particles at mouse position
// (can drag mouse while inserting particles)
/* 
Step 1: Get the Canvas-Relative Coordinates
You can use canvas.getBoundingClientRect() to get the exact position and scale of the canvas relative to the viewport. Subtracting these bounds from the mouse event coordinates gives you the exact pixel location on the canvas.
 
*/
// let isDrawing = false;

// mainCanvas.addEventListener("mousedown", () => (isDrawing = true));
// mainCanvas.addEventListener("mouseup", () => (isDrawing = false));

// mainCanvas.addEventListener("mousemove", function (event) {
//   if (!isDrawing) return; // Only spawn if the mouse is held down

//   const rect = mainCanvas.getBoundingClientRect();
//   const mouseX = event.clientX - rect.left;
//   const mouseY = event.clientY - rect.top;

//   qTree.insert(new Point(mouseX, mouseY, 1));
//   qTree.draw(canvasCtx);
// });
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
function resolveCollision(p1, p2) {
  let dx = p2.x - p1.x;
  let dy = p2.y - p1.y;
  let distance = Math.sqrt(dx * dx + dy * dy);

  let r1 = p1.radius || 5;
  let r2 = p2.radius || 5;

  // 1. Check if they are actually overlapping
  if (distance < r1 + r2) {
    // Overlap correction: prevents particles from sticking together
    let overlap = r1 + r2 - distance;
    let cx = (dx / distance) * overlap * 0.5;
    let cy = (dy / distance) * overlap * 0.5;
    p1.x -= cx;
    p1.y -= cy;
    p2.x += cx;
    p2.y += cy;

    // 2. Calculate Unit Normal and Unit Tangent vectors
    let unx = dx / distance;
    let uny = dy / distance;
    let utx = -uny;
    let uty = unx;

    // 3. Project current velocities onto normal and tangent vectors (Dot Product)
    let v1n = p1.vx * unx + p1.vy * uny;
    let v1t = p1.vx * utx + p1.vy * uty;
    let v2n = p2.vx * unx + p2.vy * uny;
    let v2t = p2.vx * utx + p2.vy * uty;

    // 4. Calculate new normal velocities using 1D elastic collision formulas
    let m1 = p1.mass || 1;
    let m2 = p2.mass || 1;

    let v1nPrime = (v1n * (m1 - m2) + 2 * m2 * v2n) / (m1 + m2);
    let v2nPrime = (v2n * (m2 - m1) + 2 * m1 * v1n) / (m1 + m2);

    // 5. Convert scalar velocities back into Cartesian X and Y vectors
    p1.vx = v1nPrime * unx + v1t * utx;
    p1.vy = v1nPrime * uny + v1t * uty;
    p2.vx = v2nPrime * unx + v2t * utx;
    p2.vy = v2nPrime * uny + v2t * uty;
  }
}
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
function keepInsideCanvas(particle, canvasWidth, canvasHeight) {
  let r = particle.size; // Default radius to 5 if not defined

  // Left and Right walls
  if (particle.x - r < 0) {
    particle.x = r; // Move back inside
    particle.vx *= -1; // Reverse X velocity
  } else if (particle.x + r > canvasWidth) {
    particle.x = canvasWidth - r;
    particle.vx *= -1;
  }

  // Top and Bottom walls
  if (particle.y - r < 0) {
    particle.y = r;
    particle.vy *= -1; // Reverse Y velocity
  } else if (particle.y + r > canvasHeight) {
    particle.y = canvasHeight - r;
    particle.vy *= -1;
  }
}
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
//node is a quadtree
function calculateGravityForce(particle, node, theta = 0.5) {
  // Don't calculate attraction to yourself
  if (node.totalMass === 0 || (node.boundaryPoints.length === 1 && node.boundaryPoints[0] === particle)) {
    return { fx: 0, fy: 0 };
  }

  let dx = node.centerOfMassX - particle.x;
  let dy = node.centerOfMassY - particle.y;
  let distance = Math.sqrt(dx * dx + dy * dy);

  // Softening factor to prevent divide-by-zero infinity errors when particles overlap
  const softening = 5;
  distance = Math.sqrt(dx * dx + dy * dy + softening * softening);

  let s = node.boundary.w;

  // Case 1: Node is a leaf (has no children) OR is sufficiently far away
  if (!node.hasDivided || s / distance < theta) {
    // Standard Newton's Law of Universal Gravitation: F = G * (m1 * m2) / d^2
    const G = 0.3; // Gravitational constant (adjust to scale your simulation)
    let forceMagnitude = (G * particle.mass * node.totalMass) / (distance * distance);

    return {
      fx: forceMagnitude * (dx / distance), // Directional X vector
      fy: forceMagnitude * (dy / distance), // Directional Y vector
    };
  }

  // Case 2: Node is too close and has children. We must go deeper (traverse).
  else {
    let fTL = calculateGravityForce(particle, node.topLeftBoundary, theta);
    let fTR = calculateGravityForce(particle, node.topRightBoundary, theta);
    let fBL = calculateGravityForce(particle, node.bottomLeftBoundary, theta);
    let fBR = calculateGravityForce(particle, node.bottomRightBoundary, theta);

    // Sum up the forces from all 4 sub-quadrants
    return {
      fx: fTL.fx + fTR.fx + fBL.fx + fBR.fx,
      fy: fTL.fy + fTR.fy + fBL.fy + fBR.fy,
    };
  }
}
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------
// --------------------------------------------------

/* 
The Animation Loop
Because the particles are moving, their positions change every single frame. This means your old QuadTree becomes invalid immediately.

In your main animation loop (requestAnimationFrame), you must wipe the tree clean, rebuild it from scratch, calculate forces, and update physics:

*/
const updateSimulation = () => {
  // 1. Create a brand new, empty root QuadTree every frame
  let canvasBoundary = new Rectangle(0, 0, mainCanvas.width, mainCanvas.height);
  let qtree = new QuadTree(canvasBoundary);
  // console.log("QQQ qTree ", qtree);

  // 2. Insert all particles into the fresh tree
  for (let p of particlesArr) {
    qtree.insert(p);
  }

  // 3. For each particle, calculate net forces using the tree, then move it
  for (let p of particlesArr) {
    // --- GRAVITY CALCULATION ---
    let totalForce = calculateGravityForce(p, qtree);
    p.vx += totalForce.fx / p.mass;
    p.vy += totalForce.fy / p.mass;

    // --- COLLISION DETECTION ---
    // Create a search box around this particle (e.g., double its diameter)
    let searchRadius = p.size * 2;
    let searchRange = new Rectangle(p.x - searchRadius, p.y - searchRadius, searchRadius * 2, searchRadius * 2);

    // Ask the QuadTree for particles inside this small box
    let nearbyParticles = qtree.query(searchRange);

    // Only run collision math against these close neighbors!
    for (let other of nearbyParticles) {
      if (p !== other) {
        // Don't collide a particle with itself
        resolveCollision(p, other);
      }
    }

    // --- MOVE AND BOUNDS ---
    p.x += p.vx;
    p.y += p.vy;
    keepInsideCanvas(p, mainCanvas.width, mainCanvas.height);
  }

  // 4. Clear canvas and draw particles
  canvasCtx.clearRect(0, 0, mainCanvas.width, mainCanvas.height);
  qtree.draw(canvasCtx, particleSize);
};
// --------------------------------------------------
// --------------------------------------------------
function renderLoop() {
  //QQQ
  updateSimulation();

  requestAnimationFrame(renderLoop);
}

requestAnimationFrame(renderLoop);
// --------------------------------------------------
// --------------------------------------------------
