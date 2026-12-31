"""Rebuild models/segmentation/birefnet-lite-512.onnx (only needed to change the model).

pip install onnx onnxruntime numpy
python scripts/build-birefnet.py <path to source model.onnx> [output.onnx]

Source: https://huggingface.co/senty-au/BiRefNet_lite-ONNX-dynamic/resolve/173d635935b93839608b9b9039da8d1d212471e9/onnx/model.onnx
After rebuilding, update BIREFNET_MODEL in src/lib/ai/pipelines/birefnet-runner.ts.
"""
import hashlib, os, sys, tempfile
import numpy as np
import onnx
import onnxruntime as ort
from onnx import TensorProto, helper, numpy_helper

SOURCE_SHA256 = '1e0da42f0fde010e32e938bad388457ecefe35806fde9d923421997861ae9391'
SIDE = 512

src = sys.argv[1]
dst = sys.argv[2] if len(sys.argv) > 2 else 'models/segmentation/birefnet-lite-512.onnx'
with open(src, 'rb') as f:
    if hashlib.sha256(f.read()).hexdigest() != SOURCE_SHA256:
        sys.exit('Source model checksum mismatch')

model = onnx.load(src)
for vi in list(model.graph.input) + list(model.graph.output):
    dims = vi.type.tensor_type.shape.dim
    dims[0].dim_value, dims[2].dim_value, dims[3].dim_value = 1, SIDE, SIDE
del model.graph.value_info[:]

# Folding the shape arithmetic cuts load time from ~10s to ~1.5s.
with tempfile.TemporaryDirectory() as tmp:
    fixed, folded = os.path.join(tmp, 'fixed.onnx'), os.path.join(tmp, 'folded.onnx')
    onnx.save(model, fixed)
    opts = ort.SessionOptions()
    opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_BASIC
    opts.optimized_model_filepath = folded
    opts.log_severity_level = 3
    ort.InferenceSession(fixed, opts, providers=['CPUExecutionProvider'])
    model = onnx.load(folded)

domains = {n.domain for n in model.graph.node} | {'', 'ai.onnx'}
opsets = [o for o in model.opset_import if o.domain in domains]
del model.opset_import[:]
model.opset_import.extend(opsets)

users = {}
for n in model.graph.node:
    for i in n.input:
        users.setdefault(i, []).append(n.op_type)

inits, expand = [], []
for t in model.graph.initializer:
    if t.data_type != TensorProto.FLOAT or np.prod(t.dims) < 4096:
        inits.append(t)
        continue
    w = numpy_helper.to_array(t)
    axis = 1 if w.ndim == 2 and 'MatMul' in users.get(t.name, []) else 0
    scale = (np.abs(w).max(axis=tuple(i for i in range(w.ndim) if i != axis), keepdims=True) / 127.0).astype(np.float32)
    scale[scale == 0] = 1
    q = np.clip(np.round(w / scale), -127, 127).astype(np.int8)
    inits += [numpy_helper.from_array(q, t.name + '_q'), numpy_helper.from_array(scale, t.name + '_s')]
    expand += [helper.make_node('Cast', [t.name + '_q'], [t.name + '_f'], to=TensorProto.FLOAT),
               helper.make_node('Mul', [t.name + '_f', t.name + '_s'], [t.name])]

nodes = expand + list(model.graph.node)
del model.graph.initializer[:]
model.graph.initializer.extend(inits)
del model.graph.node[:]
model.graph.node.extend(nodes)
model.doc_string = f'BiRefNet_lite by Zheng Peng et al. (MIT). Fixed {SIDE}x{SIDE} export with native DeformConv; weights stored as int8.'
onnx.save(model, dst)
with open(dst, 'rb') as f:
    data = f.read()
print(dst, len(data), hashlib.sha256(data).hexdigest())
