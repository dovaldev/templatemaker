// Original CC0 demo, drawn in memory. No remote images or user content.
export function meadow() {
  const canvas = document.createElement("canvas");
  const width = (canvas.width = canvas.height = 1200);
  const c = canvas.getContext("2d");
  c.fillStyle = "#fff4e1";
  c.fillRect(0, 0, width, width);
  function oval(x, y, w, h, angle, color) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
    c.fill();
  }
  for (let i = 0; i < 10; i++)
    for (let j = 0; j < 10; j++) {
      c.save();
      c.translate(i * 120 + 60, j * 120 + 60);
      c.rotate(Math.sin(7 * i + 11 * j) * 0.6);
      const small = (i + j) % 2;
      c.scale(small ? 0.75 : 1, small ? 0.75 : 1);
      c.strokeStyle = "#457469";
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-8, 24, 7, 48);
      c.stroke();
      oval(11, 26, 17, 6, -0.65, "#669480");
      oval(-16, 18, 16, 6, 0.68, "#385f5b");
      oval(42, -30, 4, 4, 0, "#dfa139");
      oval(-43, 29, 3, 3, 0, "#dd8c75");
      c.translate(0, -14);
      for (let p = 0; p < 8; p++) {
        c.rotate(Math.PI / 4);
        oval(
          0,
          20,
          10,
          16,
          0,
          small ? "#87a5c4" : j % 3 === 0 ? "#bc5664" : "#e9816c",
        );
      }
      oval(0, 0, 13, 13, 0, "#f7bc47");
      oval(0, 0, 6, 6, 0, "#674234");
      c.restore();
    }
  return {
    width,
    height: width,
    pixels: c.getImageData(0, 0, width, width).data,
    url: canvas.toDataURL(),
    sample: true,
  };
}
