function LandingPageSectionView({ onClose, onConfirm }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "grid",
        placeItems: "center",
        padding: "24px",
        background:
          "radial-gradient(circle at top left, rgba(250, 214, 165, 0.5), transparent 45%), #fffaf3",
        color: "#2f241a",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
      }}
    >
      <section
        style={{
          width: "min(560px, 100%)",
          borderRadius: "20px",
          background: "#ffffff",
          border: "1px solid #ead8c3",
          boxShadow: "0 22px 48px rgba(78, 52, 32, 0.14)",
          padding: "28px",
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: 0, fontSize: "clamp(1.5rem, 3vw, 2rem)" }}>Welcome to Andrei Bites</h1>
        <p style={{ margin: "14px 0 24px", lineHeight: 1.6 }}>
          Choose how you want to continue so we can send you to the right experience.
        </p>
        <div style={{ display: "flex", justifyContent: "center", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              borderRadius: "999px",
              border: "1px solid #d6bea6",
              background: "#f8ede2",
              color: "#3d2d20",
              padding: "10px 18px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Back
          </button>
          <button
            type="button"
            onClick={onConfirm}
            style={{
              borderRadius: "999px",
              border: "none",
              background: "#d8702e",
              color: "#ffffff",
              padding: "10px 20px",
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Continue
          </button>
        </div>
      </section>
    </main>
  );
}

export default LandingPageSectionView;
