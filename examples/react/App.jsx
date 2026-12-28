import { useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { City } from "./City.jsx";

export default function App() {
  const [city, setCity] = useState(null), [picked, setPicked] = useState(null);
  return (
    <div style={{ position: "relative", height: "100vh", font: "14px system-ui" }}>
      <Canvas shadows camera={{ position: [900, 520, 900], near: 2, far: 9000, fov: 45 }}>
        <color attach="background" args={["#a9c8e0"]} />
        <hemisphereLight args={["#dcebff", "#8a8172", 1.6]} />
        <directionalLight position={[-900, 900, 500]} intensity={3} />
        <City place="us/san-francisco" lat={37.7952} lon={-122.4028} radius={1500} onLoad={setCity} onPick={setPicked} />
        <OrbitControls target={[0, 80, 0]} maxPolarAngle={1.5} />
      </Canvas>
      <div style={{ position: "absolute", left: 12, top: 12, padding: "6px 10px", background: "#111c", color: "#fff" }}>{picked ? `${picked.name ?? "A building without a name"}, ${Math.round(picked.height)} m` : city ? "Click a building" : "Loading…"}</div>
      {/* The data's license requires this credit wherever people can see the city. */}
      {city && <div style={{ position: "absolute", right: 0, bottom: 0, padding: "3px 8px", background: "#111c", color: "#fff", fontSize: 11 }}>{city.credit.text}</div>}
    </div>
  );
}
