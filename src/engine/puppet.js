/**
 * High-craft Cyanide & Happiness-style vector puppet renderer,
 * matching the exact bespoke path style and palette of svgviewer-output.svg.
 * Base SVG coordinate space is ~864x1184, centered around (440, 715).
 */

import { sfx } from "./audio.js";

const PATHS = {
  backWig: new Path2D(
    "M 520 340 C 570 335, 600 370, 595 410 C 625 430, 635 475, 610 505 C 635 535, 630 575, 608 595 C 632 625, 625 668, 590 682 C 570 692, 545 685, 535 670 Z"
  ),
  frontWig: new Path2D(
    "M 315 695 C 285 715, 240 695, 245 660 C 210 655, 195 615, 218 585 C 185 560, 185 505, 222 480 C 205 445, 220 405, 255 390 C 250 345, 290 315, 330 320 C 350 280, 405 270, 440 295 C 475 275, 535 280, 555 322 C 588 332, 608 368, 588 400 C 565 385, 540 385, 515 390 C 490 390, 468 380, 455 362 C 435 395, 385 412, 348 405 C 355 422, 345 440, 322 448 C 335 475, 332 510, 312 528 C 338 550, 342 588, 322 612 C 348 632, 352 675, 315 695 Z"
  ),
  wigDetails: [
    new Path2D("M 370 328 Q 390 315 410 326"),
    new Path2D("M 380 338 Q 395 330 408 338"),
    new Path2D("M 488 338 Q 505 328 522 340"),
    new Path2D("M 495 348 Q 508 342 518 350"),
    new Path2D("M 285 375 Q 275 390 282 405"),
    new Path2D("M 295 382 Q 288 392 293 402"),
    new Path2D("M 248 432 Q 242 445 248 455"),
    new Path2D("M 258 436 Q 254 445 258 452"),
    new Path2D("M 242 505 Q 225 520 232 542 Q 238 555 250 552"),
    new Path2D("M 245 520 Q 238 530 245 538"),
    new Path2D("M 295 480 Q 305 500 288 515 Q 275 528 282 545"),
    new Path2D("M 240 605 Q 252 618 245 632 Q 238 645 252 655"),
    new Path2D("M 295 595 Q 308 612 295 628 Q 285 642 298 658"),
    new Path2D("M 565 590 Q 555 605 565 618 Q 575 632 562 645"),
    new Path2D("M 588 595 Q 598 610 588 625"),
  ],
  coatBody: new Path2D(
    "M 315 655 L 520 655 L 550 895 Q 520 925 485 935 L 462 895 L 435 938 Q 360 938 298 912 Q 290 780 315 655 Z"
  ),
  coatSeam: new Path2D("M 455 750 L 462 895"),
  lapelLeft: new Path2D("M 340 655 L 348 708 L 395 718 L 418 755 L 435 735 L 365 655 Z"),
  lapelRight: new Path2D("M 522 655 L 538 685 L 502 708 L 492 738 L 478 725 L 505 655 Z"),
  shirt: new Path2D("M 365 655 Q 435 675 505 655 L 492 715 L 420 715 Z"),
  cravat: new Path2D(
    "M 424 670 L 482 670 L 496 752 Q 488 765 478 756 Q 465 772 452 758 Q 438 770 428 756 Q 418 762 418 748 Z"
  ),
  cravatFolds: new Path2D("M 442 680 L 438 748 M 456 680 L 456 752 M 470 680 L 474 748"),
  leftLeg: new Path2D("M 342 930 Q 355 1015 316 1102"),
  rightLeg: new Path2D("M 518 925 Q 535 1005 524 1085"),
  leftArm: new Path2D("M 290 715 Q 220 795 165 725"),
  rightArm: new Path2D("M 532 695 Q 615 785 675 690"),
  leftHand: new Path2D(
    "M 165 725 C 150 725, 132 715, 130 705 C 128 698, 138 698, 145 705 C 152 712, 162 712, 165 702 C 168 692, 176 695, 175 705 C 174 715, 172 722, 165 725 Z"
  ),
  rightHand: new Path2D(
    "M 675 690 C 690 690, 705 680, 707 670 C 709 663, 699 663, 692 670 C 685 677, 675 677, 672 667 C 669 657, 661 660, 662 670 C 663 680, 668 687, 675 690 Z"
  ),
  shockedMouth: new Path2D(
    "M 428 552 C 425 532, 465 518, 505 524 C 495 535, 495 542, 502 548 C 475 548, 445 562, 428 552 Z"
  ),
  tongue: new Path2D("M 432 550 C 442 538, 462 538, 472 548 C 456 555, 440 555, 432 550 Z"),
};

export function drawPuppet(ctx, opts) {
  const {
    x,
    y,
    scale = 1,
    facing = 1,
    character = "newton", // "newton" | "leibniz"
    expression = "deadpan", // "deadpan" | "smug" | "angry" | "panic" | "cool"
    sweating = false,
    chilling = false,
    running = false,
    tiptoe = false,
    sitting = false,
    warden = false,
    kickPose = false,
    armPose = "idle", // "idle" | "leaning" | "bonked" | "running" | "punch" | "grab"
    showShadow = true,
    squashX = 1,
    squashY = 1,
    leanAngle = 0,
    throwAngle = null, // radians around shoulder (532, 695) when aiming/throwing
    heldItem = null, // "mercury"
    time = 0,
    talking = null,
  } = opts;

  // Base character height in SVG coords is ~820px; normalize so scale=1 is ~165px tall
  const svgScale = 0.2 * scale;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * squashX, squashY);
  if (leanAngle) ctx.rotate(leanAngle);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (chilling) {
    // Sleek lawn chair behind Newton
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(-46, -8);
    ctx.lineTo(-24, 48);
    ctx.lineTo(30, 48);
    ctx.lineTo(44, 24);
    ctx.stroke();

    ctx.fillStyle = "#D96B66";
    ctx.beginPath();
    ctx.roundRect(-42, 18, 68, 13, 6);
    ctx.fill();
    ctx.stroke();

    ctx.rotate(-0.24);
  }

  ctx.scale(svgScale, svgScale);
  // Center around torso/neck (440, 710)
  ctx.translate(-440, -710);

  const outline = "#111111";
  const coatColor = character === "newton" ? "#514E6E" : "#35536B";
  const wigColor = character === "newton" ? "#E3E2DF" : "#4A3628";
  const wigDetailColor = character === "newton" ? "#8C8B88" : "#2D1E14";

  // --- Ground Shadow Lines ---
  if (showShadow) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 4;
    const shadowLines = [
      [220, 1102, 290, 1095],
      [265, 1108, 345, 1097],
      [390, 1102, 480, 1092],
      [392, 1109, 515, 1095],
      [482, 1109, 515, 1105],
      [575, 1097, 598, 1095],
      [560, 1105, 635, 1098],
    ];
    for (const [x1, y1, x2, y2] of shadowLines) {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
  }

  // --- Warden Dramatic Fluttering Cape (behind body & legs) ---
  if (warden) {
    const flap = Math.sin(time * 9) * 28;
    ctx.fillStyle = "#181920";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(315, 655);
    ctx.quadraticCurveTo(150 + flap * 0.4, 830, 85 + flap, 1065);
    ctx.quadraticCurveTo(220, 1085 + flap * 0.3, 395, 1020);
    ctx.lineTo(445, 665);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // --- Legs & Feet ---
  ctx.strokeStyle = outline;
  ctx.lineWidth = 14;
  if (kickPose) {
    // Standing leg + high karate kick straight forward!
    ctx.beginPath();
    ctx.moveTo(355, 925);
    ctx.lineTo(340, 1098);
    ctx.moveTo(495, 920);
    ctx.lineTo(725, 865);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(340, 1102, 26, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(738, 862, 26, 12, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (tiptoe) {
    // Rapid Tom & Jerry "twinkle-toe" patter on tippy-toes!
    const step = Math.sin(time * 38);
    for (const dir of [-1, 1]) {
      const s = step * dir;
      const hipX = dir === -1 ? 358 : 500;
      const kneeX = hipX + 26 + s * 16;
      const kneeY = 1005 - Math.max(0, s) * 26;
      const footX = kneeX - 4 + s * 12;
      const footY = 1100 - Math.max(0, s) * 28;
      ctx.beginPath();
      ctx.moveTo(hipX, 925);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(footX + 8, footY + 4, 18, 8, 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sitting) {
    // Sitting slumped on grass under apple tree
    ctx.beginPath();
    ctx.moveTo(355, 925);
    ctx.quadraticCurveTo(430, 965, 515, 945);
    ctx.moveTo(495, 920);
    ctx.quadraticCurveTo(565, 960, 635, 938);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(528, 942, 24, 11, -0.3, 0, Math.PI * 2);
    ctx.ellipse(646, 935, 24, 11, -0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (running) {
    // Cartoon sprinting leg cycle
    const stride = Math.sin(time * 16);
    for (const dir of [-1, 1]) {
      const s = stride * dir;
      const hipX = dir === -1 ? 358 : 500;
      const kneeX = hipX + s * 65;
      const kneeY = 1015 - Math.abs(s) * 28;
      const footX = kneeX + s * 45;
      const footY = 1095 - Math.max(0, s) * 45;
      ctx.beginPath();
      ctx.moveTo(hipX, 925);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.ellipse(footX + 16, footY, 26, 11, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.stroke(PATHS.leftLeg);
    ctx.stroke(PATHS.rightLeg);

    ctx.fillStyle = outline;
    ctx.save();
    ctx.translate(334, 1104);
    ctx.rotate((10 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(544, 1088);
    ctx.rotate((8 * Math.PI) / 180);
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // --- Arms & Expressive Hands ---
  ctx.save();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 14;
  const effectivePose = running && armPose === "idle" ? "running" : armPose;

  if (throwAngle !== null) {
    ctx.stroke(PATHS.leftArm);
    ctx.fillStyle = outline;
    ctx.fill(PATHS.leftHand);

    // Dynamic throwing right arm pivoted from shoulder (532, 695)
    ctx.save();
    ctx.translate(532, 695);
    ctx.rotate(throwAngle);
    ctx.strokeStyle = outline;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(65, 35, 130, -10);
    ctx.stroke();

    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(135, -14, 15, 0, Math.PI * 2);
    ctx.fill();

    if (heldItem === "mercury") {
      ctx.fillStyle = "#C9EFE0";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(165, -26, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(153, -38, 11, 0, Math.PI * 2);
      ctx.fill();
    } else if (heldItem === "flask") {
      ctx.save();
      ctx.translate(158, -18);
      ctx.rotate(0.45);
      ctx.fillStyle = "#DFF7EC";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 9;
      ctx.fillRect(-16, -98, 32, 55);
      ctx.strokeRect(-16, -98, 32, 55);
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#63C74D";
      ctx.beginPath();
      ctx.arc(0, 8, 42, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (effectivePose === "leaning") {
    // Relaxed folded/resting arms while leaning against the tree
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(240, 790, 325, 810);
    ctx.moveTo(532, 695);
    ctx.quadraticCurveTo(595, 765, 485, 800);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(328, 812, 13, 0, Math.PI * 2);
    ctx.arc(482, 800, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectivePose === "bonked") {
    // Both hands clutching top of head in shock!
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(210, 520, 355, 345);
    ctx.moveTo(532, 695);
    ctx.quadraticCurveTo(640, 515, 515, 342);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(358, 342, 15, 0, Math.PI * 2);
    ctx.arc(512, 340, 15, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectivePose === "punch") {
    // Snap right fist straight forward!
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(235, 765, 290, 815);
    ctx.moveTo(532, 695);
    ctx.lineTo(765, 680);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(290, 815, 14, 0, Math.PI * 2);
    ctx.arc(776, 680, 22, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectivePose === "grab") {
    // Both arms reaching forward to grab Chaloner's collar
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(445, 725, 650, 675);
    ctx.moveTo(532, 695);
    ctx.quadraticCurveTo(605, 705, 685, 675);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(655, 675, 16, 0, Math.PI * 2);
    ctx.arc(690, 675, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (tiptoe) {
    // Awkward quiet T-Rex/sneaking arms while tiptoeing away!
    const bob = Math.sin(time * 8) * 14;
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(255, 760, 325, 770 + bob);
    ctx.moveTo(532, 695);
    ctx.quadraticCurveTo(615, 745, 650, 755 - bob);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(328, 770 + bob, 13, 0, Math.PI * 2);
    ctx.arc(654, 755 - bob, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectivePose === "running") {
    // Snappy sprinting arm pump in opposite phase to legs!
    const swing = Math.sin(time * 16);
    const lx = 298 + swing * 95;
    const ly = 795 - Math.abs(swing) * 30;
    const rx = 532 - swing * 95;
    const ry = 785 - Math.abs(swing) * 30;
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(285 + swing * 40, 775, lx, ly);
    ctx.moveTo(532, 695);
    ctx.quadraticCurveTo(545 - swing * 40, 765, rx, ry);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(lx, ly, 14, 0, Math.PI * 2);
    ctx.arc(rx, ry, 14, 0, Math.PI * 2);
    ctx.fill();
  } else if (effectivePose === "point") {
    // Left arm (holding flask if heldItem === "flask"), right arm visibly pointing forward!
    ctx.beginPath();
    ctx.moveTo(298, 705);
    ctx.quadraticCurveTo(235, 760, 188, 735);
    ctx.moveTo(532, 695);
    ctx.lineTo(715, 675);
    ctx.stroke();
    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.arc(185, 733, 14, 0, Math.PI * 2);
    ctx.arc(718, 675, 13, 0, Math.PI * 2);
    ctx.fill();
    // Pointing finger
    ctx.beginPath();
    ctx.moveTo(720, 673);
    ctx.lineTo(748, 668);
    ctx.stroke();

    if (heldItem === "flask") {
      ctx.save();
      ctx.translate(175, 725);
      ctx.rotate(-0.25);
      ctx.fillStyle = "#DFF7EC";
      ctx.strokeStyle = outline;
      ctx.lineWidth = 9;
      ctx.fillRect(-16, -98, 32, 55);
      ctx.strokeRect(-16, -98, 32, 55);
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#63C74D";
      ctx.beginPath();
      ctx.arc(0, 8, 42, 0, Math.PI);
      ctx.fill();
      ctx.restore();
    }
  } else {
    const armBounce = chilling ? 0 : Math.sin(time * 7) * 14;
    ctx.translate(0, armBounce * 0.4);
    ctx.save();
    ctx.translate(18, 0);
    ctx.stroke(PATHS.leftArm);
    ctx.fillStyle = outline;
    ctx.fill(PATHS.leftHand);
    ctx.restore();
    ctx.save();
    ctx.translate(-12, 0);
    ctx.stroke(PATHS.rightArm);
    ctx.fillStyle = outline;
    ctx.fill(PATHS.rightHand);
    ctx.restore();
  }
  ctx.restore();

  // --- 17th Century Coat & Cravat ---
  ctx.strokeStyle = outline;
  ctx.lineWidth = 9;
  ctx.fillStyle = coatColor;
  ctx.fill(PATHS.coatBody);
  ctx.stroke(PATHS.coatBody);
  ctx.stroke(PATHS.coatSeam);

  ctx.fill(PATHS.lapelLeft);
  ctx.stroke(PATHS.lapelLeft);
  ctx.fill(PATHS.lapelRight);
  ctx.stroke(PATHS.lapelRight);

  ctx.fillStyle = "#FBF9F5";
  ctx.fill(PATHS.shirt);
  ctx.stroke(PATHS.shirt);
  ctx.fill(PATHS.cravat);
  ctx.stroke(PATHS.cravat);

  ctx.lineWidth = 4;
  ctx.stroke(PATHS.cravatFolds);

  // Coat Buttons & Buttonholes
  for (const [bx, by] of [
    [442, 795],
    [445, 832],
    [448, 870],
  ]) {
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (const [lx, ly] of [
    [472, 792],
    [474, 830],
    [476, 868],
  ]) {
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + 10, ly);
    ctx.stroke();
  }

  // --- Warden Crude Black Sack Mask (replaces wig when warden=true) ---
  if (warden) {
    // Sack hood with two goofy tied pointy ears
    ctx.fillStyle = "#22232B";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(300, 668);
    ctx.quadraticCurveTo(260, 480, 315, 320);
    // Left pointy ear
    ctx.lineTo(292, 208);
    ctx.lineTo(385, 292);
    // Top of sack
    ctx.quadraticCurveTo(440, 272, 495, 292);
    // Right pointy ear
    ctx.lineTo(575, 205);
    ctx.lineTo(568, 322);
    ctx.quadraticCurveTo(625, 480, 582, 668);
    ctx.quadraticCurveTo(440, 692, 300, 668);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Scruffy rope cinch around neck
    ctx.strokeStyle = "#8B6B4A";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(315, 658);
    ctx.quadraticCurveTo(440, 678, 565, 658);
    ctx.stroke();
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Cutout eye holes showing Newton's skin + intense dot eyes
    ctx.fillStyle = "#F9CEAA";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(414, 482, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(526, 476, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = outline;
    ctx.beginPath();
    ctx.ellipse(416, 482, 11, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(528, 476, 11, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // --- Back Layer of Wig ---
    ctx.fillStyle = wigColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 9;
    ctx.fill(PATHS.backWig);
    ctx.stroke(PATHS.backWig);

    // --- Head ---
    ctx.fillStyle = "#F9CEAA";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(440, 495, 155, 165, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // --- Facial Features ---
  if (expression === "trippy") {
    // Mercury-high spiral eyes + goofy grin
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    for (const [ex, ey] of [
      [414, 482],
      [526, 476],
    ]) {
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.25) {
        const r = a * 2.4;
        const px = ex + Math.cos(a + time * 6) * r;
        const py = ey + Math.sin(a + time * 6) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const trippyActive = sfx.getActiveVoiceName();
    const trippyFlap =
      (talking !== null ? talking : Boolean(trippyActive)) &&
      Math.sin(performance.now() * 0.015) > 0;
    ctx.lineWidth = 7;
    if (trippyFlap) {
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(426, 542);
      ctx.quadraticCurveTo(475, 560, 520, 536);
      ctx.quadraticCurveTo(478, 600, 426, 542);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(426, 542);
      ctx.quadraticCurveTo(475, 576, 520, 536);
      ctx.stroke();
    }
  } else if (expression === "cool") {
    // Deal-with-it shades
    ctx.fillStyle = "#111111";
    ctx.fillRect(380, 456, 72, 42);
    ctx.fillRect(482, 456, 72, 42);
    ctx.fillRect(450, 466, 36, 12);
    ctx.strokeStyle = "#111111";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(310, 468);
    ctx.lineTo(385, 468);
    ctx.stroke();

    // Cool smirk
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(430, 548);
    ctx.quadraticCurveTo(475, 568, 518, 535);
    ctx.stroke();
  } else {
    // Classic C&H oval eyes
    ctx.fillStyle = outline;
    const eyeRy = expression === "panic" ? 20 : 16;
    ctx.beginPath();
    ctx.ellipse(414, 482, 13, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(526, 476, 13, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows per expression
    ctx.strokeStyle = outline;
    ctx.lineWidth = 6;
    if (expression === "angry") {
      ctx.beginPath();
      ctx.moveTo(378, 425);
      ctx.lineTo(432, 452);
      ctx.moveTo(558, 420);
      ctx.lineTo(506, 448);
      ctx.stroke();
    } else if (expression === "smug") {
      ctx.beginPath();
      ctx.moveTo(385, 434);
      ctx.quadraticCurveTo(414, 412, 436, 434);
      ctx.moveTo(498, 438);
      ctx.lineTo(552, 442);
      ctx.stroke();
    } else if (expression === "panic") {
      ctx.beginPath();
      ctx.moveTo(380, 445);
      ctx.lineTo(422, 432);
      ctx.moveTo(505, 412);
      ctx.quadraticCurveTo(525, 398, 542, 414);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(432, 422);
      ctx.quadraticCurveTo(436, 428, 432, 434);
      ctx.stroke();
    } else {
      // Deadpan / Sad
      if (expression === "sad") {
        ctx.beginPath();
        ctx.moveTo(384, 444);
        ctx.lineTo(432, 428);
        ctx.moveTo(554, 444);
        ctx.lineTo(506, 428);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(390, 446);
        ctx.lineTo(435, 446);
        ctx.moveTo(504, 442);
        ctx.lineTo(548, 442);
        ctx.stroke();
      }
    }

    // Mouth (expression-aware cartoon flap while character's voice clip is playing!)
    const activeVoice = sfx.getActiveVoiceName();
    const isThisSpeaker =
      talking !== null
        ? talking
        : Boolean(
            activeVoice &&
              (opts.character === "leibniz"
                ? activeVoice === "ch6_intro_1.wav" || activeVoice === "ch6_intro_3.wav"
                : !activeVoice.startsWith("ch6_intro_1") &&
                  !activeVoice.startsWith("ch6_intro_3") &&
                  !activeVoice.includes("narrator") &&
                  !activeVoice.includes("inquiry") &&
                  !activeVoice.includes("verdict") &&
                  !activeVoice.includes("fail") &&
                  !activeVoice.includes("lord_thanks") &&
                  !activeVoice.includes("hooke") &&
                  activeVoice !== "ch5_reveal_1.wav" &&
                  activeVoice !== "ch5_reveal_3.wav" &&
                  activeVoice !== "ch5_reveal_5.wav")
          );
    const flapOpen = isThisSpeaker && Math.sin(performance.now() * 0.015) > 0;
    ctx.lineWidth = 7;
    if (flapOpen) {
      ctx.fillStyle = outline;
      if (expression === "panic" || expression === "angry") {
        ctx.fill(PATHS.shockedMouth);
        ctx.stroke(PATHS.shockedMouth);
        ctx.fillStyle = "#D96B66";
        ctx.fill(PATHS.tongue);
      } else if (expression === "smug") {
        ctx.beginPath();
        ctx.moveTo(432, 544);
        ctx.quadraticCurveTo(476, 562, 514, 536);
        ctx.quadraticCurveTo(478, 594, 432, 544);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (expression === "sad") {
        ctx.beginPath();
        ctx.ellipse(472, 558, 30, 18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(470, 548, 28, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (expression === "panic" || expression === "angry") {
      if (isThisSpeaker) {
        ctx.beginPath();
        ctx.ellipse(472, 552, 26, 9, 0, 0, Math.PI * 2);
        ctx.fillStyle = outline;
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = outline;
        ctx.fill(PATHS.shockedMouth);
        ctx.stroke(PATHS.shockedMouth);
        ctx.fillStyle = "#D96B66";
        ctx.fill(PATHS.tongue);
      }
    } else if (expression === "smug") {
      ctx.beginPath();
      ctx.moveTo(432, 545);
      ctx.quadraticCurveTo(475, 565, 515, 535);
      ctx.stroke();
    } else if (expression === "sad") {
      ctx.beginPath();
      ctx.moveTo(430, 562);
      ctx.quadraticCurveTo(472, 526, 514, 562);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(435, 546);
      ctx.lineTo(505, 546);
      ctx.stroke();
    }
  }

    // --- Front & Top Wig Curls ---
    ctx.fillStyle = wigColor;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 9;
    ctx.fill(PATHS.frontWig);
    ctx.stroke(PATHS.frontWig);

    ctx.strokeStyle = wigDetailColor;
    ctx.lineWidth = 3.5;
    for (const d of PATHS.wigDetails) {
      ctx.stroke(d);
    }
  }

  // --- Sweat Drops (for furiously sweating Leibniz) ---
  if (sweating) {
    const dropOffset = (time * 180) % 95;
    const drops = [
      [350, 380 + dropOffset],
      [560, 410 + ((dropOffset + 45) % 95)],
      [460, 340 + ((dropOffset + 20) % 95)],
    ];
    ctx.fillStyle = "#5BC0FF";
    ctx.strokeStyle = outline;
    ctx.lineWidth = 5;
    for (const [dx, dy] of drops) {
      ctx.beginPath();
      ctx.moveTo(dx, dy - 26);
      ctx.quadraticCurveTo(dx + 22, dy + 8, dx, dy + 22);
      ctx.quadraticCurveTo(dx - 22, dy + 8, dx, dy - 26);
      ctx.fill();
      ctx.stroke();
    }
  }

  ctx.restore();
}
