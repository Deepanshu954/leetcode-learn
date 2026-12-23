import { useState } from 'react';
import { signUpload, textToSign } from '../lib/signature';
import { be, fe } from '../lib/source';
import { Demo } from './Demo';

const SECRET = 'a-made-up-secret';
const SIGNED = { public_id: 'leetcode-solutions/64b0/64b2_1767225600', timestamp: 1_767_225_600 };

export function UploadDemo({ route }: { route: string }) {
  const [name, setName] = useState(SIGNED.public_id);
  const [time, setTime] = useState(SIGNED.timestamp);
  const signature = signUpload(SIGNED, SECRET);
  const received = signUpload({ public_id: name, timestamp: time }, SECRET);
  const ok = signature === received;
  return (
    <Demo route={route} title="Sign an upload" lead="The API signs one file name at one moment. Change either on the way and see whether Cloudinary would still accept it." code={[be('controllers/videoSection.js', 25, 38), fe('components/AdminUpload.jsx', 48, 57)]} see={['/docs/video', '/questions/12']}>
      <div className="demo-two">
        <div className="flow">
          <h2 className="small-title">1. The API signs</h2>
          <p className="wire"><code>{textToSign(SIGNED)}</code><code className="secret">+ the secret</code></p>
          <p>Hashed with SHA-1, that gives the signature:</p>
          <p className="wire"><code>{signature}</code></p>
        </div>
        <div className="flow">
          <h2 className="small-title">2. The browser sends</h2>
          <label className="field"><span>File name</span><input value={name} spellCheck={false} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>Time, in seconds since 1970</span><input type="number" value={time} onChange={(e) => setTime(Number(e.target.value))} /></label>
          <button type="button" className="link" disabled={ok} onClick={() => { setName(SIGNED.public_id); setTime(SIGNED.timestamp); }}>Undo the changes</button>
        </div>
      </div>
      <div className="flow" aria-live="polite">
        <h2 className="small-title">3. Cloudinary repeats the calculation</h2>
        <p className="wire"><code>{received}</code></p>
        <p className="answer" data-ok={ok}>{ok ? 'The same. The upload is accepted.' : 'Different. The upload is refused.'}</p>
        <p className="note">The secret here is made up. The browser never sees the real one, so it cannot make a matching signature for another name.</p>
      </div>
    </Demo>
  );
}
