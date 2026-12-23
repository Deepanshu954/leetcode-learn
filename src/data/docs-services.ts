import results from '../../experiments/results.json';
import { be, fe } from '../lib/source';
import { LANES, call, code, links, list, reply, sample, sequence, table, text } from './blocks';
import type { Doc } from './types';

const seen = results.asCommitted;

export const tutor: Doc = {
  id: 'tutor',
  title: 'The AI tutor',
  lead: 'A chat next to the problem. The page sends the conversation, the API adds the rules, Gemini answers.',
  sections: [
    {
      title: 'What is sent',
      blocks: [
        text('There is no chat history on the server. The page keeps the messages and sends all of them with every question. The API wraps them in a long instruction: who the tutor is, which problem this is, how to give a hint, and what to refuse.'),
        table(
          ['Part of the request', 'Comes from', 'Arrives as'],
          [
            ['The conversation', 'The page', 'Everything except the newest question'],
            ['Title and description', 'The page', 'Text, as intended'],
            ['Examples', 'The page', '`[object Object]`, once per example'],
            ['Starter code', 'The page', '`[object Object]`, once per language'],
            ['The user’s own code', 'Nobody', 'It is never sent'],
          ],
        ),
      ],
      beside: [code(be('controllers/solveDoubt.js', 13, 20)), sample('What the model received', seen.prompt.lines.join('\n'))],
    },
    {
      title: 'One message behind',
      blocks: [
        text('The page adds the new question to its list and then sends the list. But `setMessages` does not change the list at once. It asks React to draw the page again with a new list, and the function that is still running keeps the old one.'),
        table(
          ['You ask', 'The last thing the model reads'],
          [
            ['“Is a hash map useful here?”', `“${seen.page.chatRequests[0].at(-1)!.replace(/^\w+: /, '')}”, the built-in small talk`],
            ['“What about negatives?”', 'Its own answer to the small talk'],
          ],
          'Recorded in the browser.',
        ),
        text('The fix is to build the new list first and use it twice: once for the page, once for the request.'),
        links('/demos/chat'),
      ],
      beside: [code(fe('components/ChatAi.jsx', 24, 38))],
    },
    {
      title: 'Rules are not a lock',
      blocks: [
        text('The instruction says to discuss only the current problem. A language model usually follows that, and nothing enforces it.'),
        text('The title and the description come from the browser, not from the database. Anyone who is signed in can send their own, and use the project’s AI account for whatever they like. Sending only the problem’s id and looking up the rest on the server would close that.'),
      ],
      beside: [code(be('controllers/solveDoubt.js', 3, 11)), code(be('controllers/solveDoubt.js', 66, 70))],
    },
    {
      title: 'When Gemini says no',
      blocks: [
        text('The call runs in an inner function, `main()`, which is started without `await`. The surrounding `try` has finished by the time an error arrives, so nobody catches it, and Node ends the process. **One failed question stops the API for every user.** Adding one word, `await`, turns that into an ordinary error message.'),
        text('This is not a rare case. The code asks for the model `gemini-1.5-flash`, and [Google’s changelog](https://ai.google.dev/gemini-api/docs/changelog) lists that name among the models shut down in September 2025. That was not tested here, because it needs a real account.'),
        links('/lab'),
      ],
      beside: [code(be('controllers/solveDoubt.js', 84, 96))],
    },
  ],
};

export const video: Doc = {
  id: 'video',
  title: 'Editorial videos',
  lead: 'The largest files in the project, moved without touching its server.',
  sections: [
    {
      title: 'Three steps to upload',
      blocks: [
        sequence(
          'From the admin’s file to a stored record',
          [LANES.browser, LANES.api, LANES.cloudinary, LANES.mongo],
          [
            call('browser', 'api', '1. may I upload for this problem?'),
            reply('api', 'browser', 'signature, time, file name'),
            call('browser', 'cloudinary', '2. the video and the signature'),
            reply('cloudinary', 'browser', 'address and length'),
            call('browser', 'api', '3. please save this'),
            call('api', 'cloudinary', 'is it really there?'),
            call('api', 'mongo', 'save the record'),
          ],
        ),
        text('Sending the file through the API would mean receiving 100 MB, keeping it, and sending it again. This way the API handles a few hundred bytes.'),
      ],
    },
    {
      title: 'What a signature is',
      blocks: [
        text('The API writes down exactly what is allowed, one file name at one time, adds a secret that only it and Cloudinary know, and hashes the result. Cloudinary repeats the calculation. If the browser changes the file name, the hashes differ and the upload is refused.'),
        text('The API key in the reply is not a secret. It says which account is meant, like a user name.'),
        links('/demos/upload'),
      ],
      beside: [code(be('controllers/videoSection.js', 25, 38))],
    },
    {
      title: 'Saving the record',
      blocks: [
        text('Before saving, the API asks Cloudinary whether the video exists. The length is taken from that answer. The address is taken from the browser.'),
        text('The preview picture goes wrong. `cloudinary.image()` returns a piece of HTML, not an address, and the player uses it as the address of its poster picture. The commented-out lines above it call `cloudinary.url()`, which would have been right.'),
      ],
      beside: [code(be('controllers/videoSection.js', 81, 93)), sample('Stored as `thumbnailUrl`', seen.thumbnail)],
    },
    {
      title: 'Watching',
      blocks: [
        text('The Editorial tab uses the browser’s own `video` element with hand-made controls. It is shown for every problem, with or without a video. Without one, the player is empty and its length reads “NaN:NaN”, because the duration is missing and the arithmetic goes on regardless.'),
      ],
      beside: [code(fe('components/Editorial.jsx', 11, 15))],
    },
    {
      title: 'Replacing and deleting',
      blocks: [
        list(
          'There is no replacing. Upload a second video for a problem and both are kept, but `findOne` returns the older one, so the new one is never seen. Delete first, then upload.',
          'The record goes first, then the file. If Cloudinary fails in between, the file stays there with nothing pointing to it.',
          'The admin page asks “Are you sure you want to delete this problem?” although only the video is deleted, and then removes the whole row from its list until the page is reloaded.',
        ),
      ],
      beside: [code(be('controllers/videoSection.js', 126, 137)), code(fe('components/AdminVideo.jsx', 27, 33))],
    },
  ],
};
