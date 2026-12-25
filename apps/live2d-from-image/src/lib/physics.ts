/** 头发 / 呆毛：弹簧跟随头部转角 */
export class SpringFollower {
  position = 0
  velocity = 0
  stiffness: number
  damping: number

  constructor(stiffness = 140, damping = 16) {
    this.stiffness = stiffness
    this.damping = damping
  }

  reset(value = 0) {
    this.position = value
    this.velocity = 0
  }

  update(target: number, dt: number) {
    const safeDt = Math.min(dt, 0.05)
    const force =
      (target - this.position) * this.stiffness - this.velocity * this.damping
    this.velocity += force * safeDt
    this.position += this.velocity * safeDt
  }
}

/** 身体：指数平滑跟随头部，体现延迟 */
export class DelayedFollower {
  current = 0
  responsiveness: number

  constructor(responsiveness = 5) {
    this.responsiveness = responsiveness
  }

  reset(value = 0) {
    this.current = value
  }

  update(target: number, dt: number) {
    const safeDt = Math.min(dt, 0.05)
    const alpha = 1 - Math.exp(-this.responsiveness * safeDt)
    this.current += (target - this.current) * alpha
  }
}

export type PhysicsBundle = {
  hairBack: SpringFollower
  hairFront: SpringFollower
  ahoge: SpringFollower
  body: DelayedFollower
}

export function createPhysics(): PhysicsBundle {
  return {
    hairBack: new SpringFollower(120, 14),
    hairFront: new SpringFollower(160, 18),
    ahoge: new SpringFollower(200, 12),
    body: new DelayedFollower(4.2),
  }
}

export function stepPhysics(
  physics: PhysicsBundle,
  headAngleZ: number,
  dt: number,
) {
  physics.hairBack.update(headAngleZ * 0.85, dt)
  physics.hairFront.update(headAngleZ * 0.65, dt)
  physics.ahoge.update(headAngleZ * 1.15, dt)
  physics.body.update(headAngleZ * 0.35, dt)
}