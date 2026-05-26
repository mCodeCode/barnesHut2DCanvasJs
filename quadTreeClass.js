// --------------------------------------------------
// --------------------------------------------------
class Point {
  constructor(x, y, mass, type = null, size) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.mass = mass;
    this.type = type;
    this.size = size;
  }
}

// --------------------------------------------------
// --------------------------------------------------
class Rectangle {
  constructor(x, y, w, h) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
  }

  // ---------------------------
  // ---------------------------
  // A point (x, y)
  // is inside a rectangle defined by (rectX, rectY, width, height)
  // if: (x >= rectX)
  //     (x <= rectX + width)
  //     (y  >= rectY)
  //     (y <= rectY + height)
  contains(point) {
    let px = point.x;
    let py = point.y;
    let rx = this.x;
    let ry = this.y;
    let rw = this.w;
    let rh = this.h;
    return px >= rx && px < rx + rw && py >= ry && py < ry + rh;
  }
  // ---------------------------
  // ---------------------------
  // Checks if another rectangle overlaps with this one
  intersects(range) {
    return !(
      range.x > this.x + this.w || // Range is completely to the right
      range.x + range.w < this.x || // Range is completely to the left
      range.y > this.y + this.h || // Range is completely below
      range.y + range.h < this.y // Range is completely above
    );
  }
}
// --------------------------------------------------
// --------------------------------------------------
// the quadtree works like this :
//*  it starts at the root with a boundary with size equal to the canvas (or the screen size, or the container of the simulation)
//* you insert points into the quadtree at random positions
//* when you insert points, check the current boundary capacity
//  ---> if its full , subdivide, creating 4 new boundaries inside the current one
//  ---> after creating the boundaries, check where the point is located and insert it
//       in the correct boundary (top left, top right, botton left, bottom right)
// the division is taking a rectangle and dividing that rectangle into 4 small rectangles, each one a new quadtree.
//* this process repeats, untill the point/all points are inserted into a quadtree
//* each quadTree has a list of points to keep track of, along with a variable to check if its full

//new Rectangle(canvW / 2, canvH / 2, canvW / 2, canvH / 2); for subdivision
class QuadTree {
  // ---------------------------
  // ---------------------------
  constructor(boundary) {
    this.boundary = boundary;
    this.capacity = 4;
    this.boundaryPoints = [];
    this.hasDivided = false;

    // Barnes-Hut properties
    this.totalMass = 0;
    this.centerOfMassX = 0;
    this.centerOfMassY = 0;
  }

  // ---------------------------
  // ---------------------------
  /*
 When you subdivide a rectangle,
 the width and height do cut in half (this.boundary.w / 2),
  but the X and Y starting positions for the right and bottom quadrants must be offsets relative to the parent's current position (this.boundary.x and this.boundary.y)
  If your parent tree is a deep nested node shifted over to X = 400, its child shouldn't start at half the width; it should start at 400 + (width / 2).
 */
  subdivide() {
    let x = this.boundary.x;
    let y = this.boundary.y;
    let w = this.boundary.w / 2;
    let h = this.boundary.h / 2;

    // Top Left: Starts at parent X, Y
    let tlBox = new Rectangle(x, y, w, h);
    this.topLeftBoundary = new QuadTree(tlBox);

    // Top Right: Shifts right by half-width
    let trBox = new Rectangle(x + w, y, w, h);
    this.topRightBoundary = new QuadTree(trBox);

    // Bottom Left: Shifts down by half-height
    let blBox = new Rectangle(x, y + h, w, h);
    this.bottomLeftBoundary = new QuadTree(blBox);

    // Bottom Right: Shifts right by half-width AND down by half-height
    let brBox = new Rectangle(x + w, y + h, w, h);
    this.bottomRightBoundary = new QuadTree(brBox);

    this.hasDivided = true;
  }
  // ---------------------------
  // ---------------------------
  insert(point) {
    //check if point position falls into current boundary before inserting
    if (!this.boundary.contains(point)) return;

    // Update Center of Mass and Total Mass of this node
    // (Assuming each point has a point.mass property, e.g., 1)
    let newMass = this.totalMass + point.mass;
    this.centerOfMassX = (this.centerOfMassX * this.totalMass + point.x * point.mass) / newMass;
    this.centerOfMassY = (this.centerOfMassY * this.totalMass + point.y * point.mass) / newMass;
    this.totalMass = newMass;

    //----
    if (this.boundaryPoints.length < this.capacity) {
      this.boundaryPoints.push(point);
    } else {
      if (!this.hasDivided) {
        //subdivide the current boundary
        this.subdivide();
      }

      //insert point in subdivision, this is recursive
      this.topLeftBoundary.insert(point);
      this.topRightBoundary.insert(point);
      this.bottomLeftBoundary.insert(point);
      this.bottomRightBoundary.insert(point);
    }
  }
  // ---------------------------
  // ---------------------------
  query(range, found = []) {
    // Step A: If the range doesn't overlap this quadrant, stop searching here!
    if (!this.boundary.intersects(range)) {
      return found;
    }

    // Step B: Check all the points stored *locally* in this specific quadrant
    for (let p of this.boundaryPoints) {
      if (range.contains(p)) {
        found.push(p);
      }
    }

    // Step C: If this node has sub-quadrants, recursively query them too
    if (this.hasDivided) {
      this.topLeftBoundary.query(range, found);
      this.topRightBoundary.query(range, found);
      this.bottomLeftBoundary.query(range, found);
      this.bottomRightBoundary.query(range, found);
    }

    return found;
  }
  // ---------------------------
  // ---------------------------
  draw(canvasCtx, particleSize) {
    // canvasCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    //---
    //---draw current boundary
    // canvasCtx.strokeStyle = "orange";
    // canvasCtx.lineWidth = 3;
    // canvasCtx.strokeRect(this.boundary.x, this.boundary.y, this.boundary.w, this.boundary.h);

    for (let i = 0; i < this.boundaryPoints.length; i++) {
      const p = this.boundaryPoints[i];
      canvasCtx.fillStyle = "orange";
      canvasCtx.fillRect(p.x, p.y, particleSize, particleSize);
    }

    if (this.hasDivided) {
      this.topLeftBoundary.draw(canvasCtx, particleSize);
      this.topRightBoundary.draw(canvasCtx, particleSize);
      this.bottomLeftBoundary.draw(canvasCtx, particleSize);
      this.bottomRightBoundary.draw(canvasCtx, particleSize);
    }
  }
}
