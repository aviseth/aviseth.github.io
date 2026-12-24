// This runs before everything else. V8's own Math.hypot is slow and leaves garbage behind, and the city asks for thousands of distances a frame.
const whole = Math.hypot; Math.hypot = function (a, b, c) { const n = arguments.length; return n === 2 ? Math.sqrt(a * a + b * b) : n === 3 ? Math.sqrt(a * a + b * b + c * c) : whole.apply(Math, arguments); };
