export default function DebugCSS() {
  return (
    <div style={{ padding: '20px' }}>
      <h1 style={{ marginBottom: '20px' }}>CSS Debug Page</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Inline Styles (Should work):</h2>
        <div style={{ 
          backgroundColor: 'blue', 
          color: 'white', 
          padding: '10px', 
          borderRadius: '5px' 
        }}>
          Blue box with inline styles
        </div>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>Tailwind Classes (Test if working):</h2>
        <div className="bg-red-500 text-white p-4 rounded-lg mb-4">
          Red box with Tailwind classes
        </div>
        <div className="bg-green-500 text-white p-4 rounded-lg mb-4">
          Green box with Tailwind classes
        </div>
        <div className="bg-blue-500 text-white p-4 rounded-lg">
          Blue box with Tailwind classes
        </div>
      </div>

      <div>
        <h2>Custom CSS Classes (From globals.css):</h2>
        <div className="gradient-text text-4xl font-bold">
          Gradient text test
        </div>
      </div>
    </div>
  );
}