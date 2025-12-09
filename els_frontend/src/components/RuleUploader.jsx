import { Upload, Check, FileJson } from 'lucide-react';
import { useState } from 'react';
import { useStore } from '../store/useStore';

export default function RuleUploader() {
  const [isDragging, setIsDragging] = useState(false);
  const { uploadRules, rulesLoaded, isLoading } = useStore();

  const handleFile = async (file) => {
    try {
      const text = await file.text();
      const rules = JSON.parse(text);

      if (!Array.isArray(rules)) {
        throw new Error('Rules must be an array');
      }

      if (rules.length === 0) {
        throw new Error('Rules array is empty');
      }

      const hasValidStructure = rules.every(r => r.id && r.description);
      if (!hasValidStructure) {
        throw new Error('Each rule must have "id" and "description" fields');
      }

      await uploadRules(rules);

    } catch (error) {
      useStore.getState().addMessage({
        type: 'error',
        content: `Rule upload failed: ${error.message}`
      });
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/json') {
      handleFile(file);
    } else {
      useStore.getState().addMessage({
        type: 'error',
        content: 'Please upload a JSON file'
      });
    }
  };

  const handleFileInput = (e) => {
    const file = e.target.files[0];
    if (file) handleFile(file);
  };

  return (
    <div className="border border-terminal-dim p-4 bg-black">
      <div className="flex items-center gap-2 mb-3">
        <Upload className="text-terminal-accent2" size={16} />
        <span className="text-terminal-text font-mono text-sm">
          [OPTIONAL] Upload Wazuh Rules
        </span>
      </div>

      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed p-6 text-center transition-colors ${
          isDragging
            ? 'border-terminal-accent2 bg-terminal-accent2 bg-opacity-10'
            : 'border-terminal-dim'
        }`}
      >
        <input
          type="file"
          accept=".json"
          onChange={handleFileInput}
          className="hidden"
          id="rule-upload"
          disabled={isLoading}
        />
        <label htmlFor="rule-upload" className={`cursor-pointer ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}>
          <div className="flex flex-col items-center gap-2">
            {rulesLoaded > 0 ? (
              <>
                <Check className="text-terminal-accent3" size={24} />
                <div className="text-terminal-accent3 font-mono text-sm font-bold">
                  {rulesLoaded} rules loaded
                </div>
                <div className="text-terminal-dim font-mono text-xs">
                  Click to replace with new rules
                </div>
              </>
            ) : (
              <>
                <FileJson className="text-terminal-dim" size={32} />
                <div className="text-terminal-dim font-mono text-xs">
                  Drop rules.json here or click to browse
                  <br />
                  <span className="text-terminal-dim text-xs">
                    Enhances NLP with rule names and IDs
                  </span>
                </div>
              </>
            )}
          </div>
        </label>
      </div>

      <div className="mt-3 text-terminal-dim font-mono text-xs space-y-1">
        <div>Expected format:</div>
        <pre className="text-terminal-dim bg-black border border-terminal-dim p-2 overflow-x-auto">
{`[
  {
    "id": 5710,
    "description": "SSH login failed",
    "level": 5,
    "groups": ["sshd", "authentication"]
  }
]`}
        </pre>
      </div>
    </div>
  );
}
