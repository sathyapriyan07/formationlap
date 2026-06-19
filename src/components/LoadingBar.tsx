export default function LoadingBar() {
  return (
    <div
      className="fixed top-0 left-0 right-0 z-[200] overflow-hidden"
      style={{ height: "3px", backgroundColor: "#15151E" }}
    >
      <div
        className="loading-bar-anim h-full"
        style={{ backgroundColor: "#E8002D", width: "35%" }}
      />
    </div>
  );
}
