import { Check, FileText, FolderOpen, MousePointer2, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import "./landing.css";

function ProductPreview() {
  return (
    <figure className="docflow-showcase" aria-label="A sample DocFlow workspace">
      <figcaption className="docflow-showcase__bar">
        <div className="docflow-showcase__path">
          <FolderOpen size={16} aria-hidden="true" />
          <span>Product Studio</span>
          <span aria-hidden="true">/</span>
          <strong>Launch plan</strong>
        </div>
        <span className="docflow-showcase__caption">Product preview</span>
      </figcaption>

      <div className="docflow-showcase__body">
        <div className="docflow-showcase__library" aria-hidden="true">
          <p>Documents</p>
          <div className="docflow-showcase__file docflow-showcase__file--active">
            <FileText size={15} /> Launch plan
          </div>
          <div className="docflow-showcase__file"><FileText size={15} /> Research</div>
          <div className="docflow-showcase__file"><FileText size={15} /> Feedback</div>
        </div>

        <div className="docflow-showcase__editor">
          <div className="docflow-showcase__meta">
            <span>Team document</span>
            <span className="docflow-showcase__saved"><Check size={14} aria-hidden="true" /> Saved</span>
          </div>
          <h2>Launch plan</h2>
          <p>Let’s review the onboarding draft before we share it with our first testers.</p>
          <p><span className="docflow-showcase__selection">Collect feedback by Thursday.</span></p>
          <span className="docflow-showcase__cursor">
            <MousePointer2 size={14} aria-hidden="true" /> Maya is editing
          </span>
        </div>

        <div className="docflow-showcase__assistant">
          <h3><Sparkles size={17} aria-hidden="true" /> AI Copilot</h3>
          <div className="docflow-showcase__summary">
            <p className="docflow-showcase__summary-title">Summary</p>
            <p>Review onboarding with the first testers and gather feedback by Thursday.</p>
          </div>
        </div>
      </div>
    </figure>
  );
}

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="docflow-landing">
      <header className="docflow-landing__header">
        <Link to="/" className="docflow-landing__brand" aria-label="DocFlow home">
          <span aria-hidden="true">DF</span>
          DocFlow
        </Link>
        {!isAuthenticated && (
          <Link to="/login" className="docflow-landing__sign-in">Sign in</Link>
        )}
      </header>

      <main className="docflow-landing__main">
        <div className="docflow-landing__pitch">
          <h1>Write together. <span>Polish with AI.</span></h1>
          <p>Work in the same document in real time, and use AI Copilot to summarize, correct, or translate selected text.</p>
          <Link to={isAuthenticated ? "/workspace" : "/register"} className="docflow-landing__cta">
            {isAuthenticated ? "Open workspace" : "Get started"}
          </Link>
        </div>
        <ProductPreview />
      </main>
    </div>
  );
}
