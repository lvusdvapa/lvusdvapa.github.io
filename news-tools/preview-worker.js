// The worker downloads model assets. Inference uses the draft locally.
import {env, pipeline} from 'https://cdn.jsdelivr.net/npm/@xenova/transformers@2.17.2/dist/transformers.min.js';

env.allowLocalModels = false;
env.backends.onnx.wasm.numThreads = 1;

self.onmessage = async ({data: draft}) => {
  try {
    self.postMessage({status:'Loading the AI writing model. The first download may take a few minutes…'});
    const edit = await pipeline('text2text-generation', 'Xenova/flan-t5-base', {quantized:true});
    self.postMessage({status:'Drafting suggested wording on this device…'});
    const paragraphs = [];
    for (const paragraph of draft.split(/\n\s*\n/)) {
      if (!paragraph.trim()) continue;
      // Work within the model's input window without dropping the end of long drafts.
      const ids = edit.tokenizer.encode(paragraph, null, {add_special_tokens:false});
      const pieces = [];
      for (let start = 0; start < ids.length; start += 380) {
        const part = edit.tokenizer.decode(ids.slice(start,start+380), {skip_special_tokens:true});
        const prompt = 'Improve the flow and clarity of this text. Keep every fact and the same point of view. Return edited prose without commentary: '+part;
        const [output] = await edit(prompt,{max_new_tokens:440,do_sample:false,repetition_penalty:1.15});
        if (!output.generated_text.trim()) throw Error('Empty preview');
        pieces.push(output.generated_text.trim());
      }
      paragraphs.push(pieces.join(' '));
    }
    self.postMessage({text:paragraphs.join('\n\n')});
  } catch (error) { self.postMessage({error:String(error.message || 'Model unavailable')}); }
};
