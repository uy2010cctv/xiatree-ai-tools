/**
 * AI Hardware Bench Calc — Pure ESM LLM VRAM, KV-Cache & Throughput Engine
 * Zero external dependencies. Runs identically in browsers and Node.js 18+.
 */

export const HARDWARE_PROFILES = [
  {
    id: 'rtx-5090-32gb',
    name: 'NVIDIA RTX 5090 32GB',
    shortName: 'RTX 5090 32GB',
    vendor: 'NVIDIA',
    tier: 'consumer',
    architecture: 'Blackwell (GDDR7)',
    vramGb: 32,
    usableMemRatio: 0.94,
    bandwidthGbs: 1792,
    gpuCount: 1,
    fp16Tflops: 209.5,
    tdpWatts: 575,
    streetPriceUsd: 1999,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'rtx-5090-32gb-local-llm-guide.html',
  },
  {
    id: 'rtx-4090-24gb',
    name: 'NVIDIA RTX 4090 24GB',
    shortName: 'RTX 4090 24GB',
    vendor: 'NVIDIA',
    tier: 'consumer',
    architecture: 'Ada Lovelace (GDDR6X)',
    vramGb: 24,
    usableMemRatio: 0.94,
    bandwidthGbs: 1008,
    gpuCount: 1,
    fp16Tflops: 165.2,
    tdpWatts: 450,
    streetPriceUsd: 1799,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'rtx-4090-24gb-local-llm-guide.html',
  },
  {
    id: 'dual-rtx-4090-48gb',
    name: 'Dual 2x RTX 4090 48GB',
    shortName: '2x RTX 4090 48GB',
    vendor: 'NVIDIA',
    tier: 'workstation',
    architecture: '2x Ada Lovelace (PCIe 4.0)',
    vramGb: 48,
    usableMemRatio: 0.94,
    bandwidthGbs: 2016,
    gpuCount: 2,
    fp16Tflops: 330.4,
    tdpWatts: 900,
    streetPriceUsd: 3598,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'dual-rtx-4090-48gb-local-llm-guide.html',
  },
  {
    id: 'dual-rtx-5090-64gb',
    name: 'Dual 2x RTX 5090 64GB',
    shortName: '2x RTX 5090 64GB',
    vendor: 'NVIDIA',
    tier: 'workstation',
    architecture: '2x Blackwell (GDDR7)',
    vramGb: 64,
    usableMemRatio: 0.95,
    bandwidthGbs: 3584,
    gpuCount: 2,
    fp16Tflops: 419.0,
    tdpWatts: 1150,
    streetPriceUsd: 3998,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'dual-rtx-5090-64gb-local-llm-guide.html',
  },
  {
    id: 'rtx-3090-24gb',
    name: 'NVIDIA RTX 3090 24GB',
    shortName: 'RTX 3090 24GB',
    vendor: 'NVIDIA',
    tier: 'consumer',
    architecture: 'Ampere (GDDR6X)',
    vramGb: 24,
    usableMemRatio: 0.94,
    bandwidthGbs: 936,
    gpuCount: 1,
    fp16Tflops: 71.0,
    tdpWatts: 350,
    streetPriceUsd: 750,
    supportsExl2: true,
    supportsFp8: false,
    guideSlug: 'rtx-3090-24gb-local-llm-guide.html',
  },
  {
    id: 'dual-rtx-3090-48gb',
    name: 'Dual 2x RTX 3090 48GB (NVLink)',
    shortName: '2x RTX 3090 48GB',
    vendor: 'NVIDIA',
    tier: 'workstation',
    architecture: '2x Ampere (NVLink)',
    vramGb: 48,
    usableMemRatio: 0.94,
    bandwidthGbs: 1872,
    gpuCount: 2,
    fp16Tflops: 142.0,
    tdpWatts: 700,
    streetPriceUsd: 1550,
    supportsExl2: true,
    supportsFp8: false,
    guideSlug: 'dual-rtx-3090-48gb-local-llm-guide.html',
  },
  {
    id: 'rtx-5080-16gb',
    name: 'NVIDIA RTX 5080 16GB',
    shortName: 'RTX 5080 16GB',
    vendor: 'NVIDIA',
    tier: 'consumer',
    architecture: 'Blackwell (GDDR7)',
    vramGb: 16,
    usableMemRatio: 0.93,
    bandwidthGbs: 960,
    gpuCount: 1,
    fp16Tflops: 112.6,
    tdpWatts: 360,
    streetPriceUsd: 999,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'rtx-5080-16gb-local-llm-guide.html',
  },
  {
    id: 'rtx-4060-ti-16gb',
    name: 'NVIDIA RTX 4060 Ti 16GB',
    shortName: 'RTX 4060 Ti 16GB',
    vendor: 'NVIDIA',
    tier: 'consumer',
    architecture: 'Ada Lovelace (GDDR6)',
    vramGb: 16,
    usableMemRatio: 0.93,
    bandwidthGbs: 288,
    gpuCount: 1,
    fp16Tflops: 44.1,
    tdpWatts: 165,
    streetPriceUsd: 449,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'rtx-4060-ti-16gb-local-llm-guide.html',
  },
  {
    id: 'rtx-6000-ada-48gb',
    name: 'NVIDIA RTX 6000 Ada 48GB',
    shortName: 'RTX 6000 Ada 48GB',
    vendor: 'NVIDIA',
    tier: 'workstation',
    architecture: 'Ada Lovelace Workstation (ECC)',
    vramGb: 48,
    usableMemRatio: 0.96,
    bandwidthGbs: 960,
    gpuCount: 1,
    fp16Tflops: 182.1,
    tdpWatts: 300,
    streetPriceUsd: 6800,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'rtx-6000-ada-48gb-local-llm-guide.html',
  },
  {
    id: 'mac-studio-m4-ultra-512gb',
    name: 'Apple Mac Studio M4 Ultra 512GB',
    shortName: 'Mac Studio M4 Ultra 512GB',
    vendor: 'Apple',
    tier: 'apple_silicon',
    architecture: 'Apple Silicon Unified Memory',
    vramGb: 512,
    usableMemRatio: 0.85,
    bandwidthGbs: 819,
    gpuCount: 1,
    fp16Tflops: 54.0,
    tdpWatts: 270,
    streetPriceUsd: 9499,
    supportsExl2: false,
    supportsFp8: false,
    guideSlug: 'mac-studio-m4-ultra-512gb-local-llm-guide.html',
  },
  {
    id: 'mac-studio-m4-max-128gb',
    name: 'Apple Mac Studio M4 Max 128GB',
    shortName: 'Mac Studio M4 Max 128GB',
    vendor: 'Apple',
    tier: 'apple_silicon',
    architecture: 'Apple Silicon Unified Memory',
    vramGb: 128,
    usableMemRatio: 0.82,
    bandwidthGbs: 546,
    gpuCount: 1,
    fp16Tflops: 36.8,
    tdpWatts: 145,
    streetPriceUsd: 3499,
    supportsExl2: false,
    supportsFp8: false,
    guideSlug: 'mac-studio-m4-max-128gb-local-llm-guide.html',
  },
  {
    id: 'mac-studio-m2-ultra-192gb',
    name: 'Apple Mac Studio M2 Ultra 192GB',
    shortName: 'Mac Studio M2 Ultra 192GB',
    vendor: 'Apple',
    tier: 'apple_silicon',
    architecture: 'Apple Silicon Unified Memory',
    vramGb: 192,
    usableMemRatio: 0.82,
    bandwidthGbs: 800,
    gpuCount: 1,
    fp16Tflops: 27.2,
    tdpWatts: 215,
    streetPriceUsd: 5599,
    supportsExl2: false,
    supportsFp8: false,
    guideSlug: 'mac-studio-m2-ultra-192gb-local-llm-guide.html',
  },
  {
    id: 'mac-mini-m4-pro-64gb',
    name: 'Apple Mac mini M4 Pro 64GB',
    shortName: 'Mac mini M4 Pro 64GB',
    vendor: 'Apple',
    tier: 'apple_silicon',
    architecture: 'Apple Silicon Unified Memory',
    vramGb: 64,
    usableMemRatio: 0.78,
    bandwidthGbs: 273,
    gpuCount: 1,
    fp16Tflops: 18.4,
    tdpWatts: 95,
    streetPriceUsd: 1999,
    supportsExl2: false,
    supportsFp8: false,
    guideSlug: 'mac-mini-m4-pro-64gb-local-llm-guide.html',
  },
  {
    id: 'nvidia-h100-80gb-sxm',
    name: 'NVIDIA H100 80GB SXM5',
    shortName: 'H100 80GB SXM5',
    vendor: 'NVIDIA',
    tier: 'datacenter',
    architecture: 'Hopper (HBM3)',
    vramGb: 80,
    usableMemRatio: 0.96,
    bandwidthGbs: 3350,
    gpuCount: 1,
    fp16Tflops: 989.0,
    tdpWatts: 700,
    streetPriceUsd: 28000,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'nvidia-h100-80gb-sxm-local-llm-guide.html',
  },
  {
    id: 'nvidia-l40s-48gb',
    name: 'NVIDIA L40S 48GB PCIe',
    shortName: 'L40S 48GB PCIe',
    vendor: 'NVIDIA',
    tier: 'datacenter',
    architecture: 'Ada Lovelace Datacenter (GDDR6 ECC)',
    vramGb: 48,
    usableMemRatio: 0.96,
    bandwidthGbs: 864,
    gpuCount: 1,
    fp16Tflops: 362.0,
    tdpWatts: 350,
    streetPriceUsd: 8200,
    supportsExl2: true,
    supportsFp8: true,
    guideSlug: 'nvidia-l40s-48gb-local-llm-guide.html',
  },
  {
    id: 'nvidia-a100-80gb-sxm',
    name: 'NVIDIA A100 80GB SXM4',
    shortName: 'A100 80GB SXM4',
    vendor: 'NVIDIA',
    tier: 'datacenter',
    architecture: 'Ampere (HBM2e)',
    vramGb: 80,
    usableMemRatio: 0.96,
    bandwidthGbs: 2039,
    gpuCount: 1,
    fp16Tflops: 312.0,
    tdpWatts: 400,
    streetPriceUsd: 14500,
    supportsExl2: true,
    supportsFp8: false,
    guideSlug: 'nvidia-a100-80gb-sxm-local-llm-guide.html',
  },
];

export const MODEL_PRESETS = [
  {
    id: 'llama-3.1-8b',
    name: 'Llama 3.1 8B Instruct',
    totalParamsB: 8.03,
    activeParamsB: 8.03,
    numLayers: 32,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'qwen-2.5-coder-14b',
    name: 'Qwen 2.5 Coder 14B',
    totalParamsB: 14.8,
    activeParamsB: 14.8,
    numLayers: 48,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 16384,
  },
  {
    id: 'gemma-3-27b',
    name: 'Gemma 3 27B IT',
    totalParamsB: 27.4,
    activeParamsB: 27.4,
    numLayers: 62,
    numKvHeads: 16,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'qwen-2.5-32b',
    name: 'Qwen 2.5 32B / DeepSeek-R1-Distill 32B',
    totalParamsB: 32.8,
    activeParamsB: 32.8,
    numLayers: 64,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 16384,
  },
  {
    id: 'llama-3.3-70b',
    name: 'Llama 3.3 70B Instruct',
    totalParamsB: 70.6,
    activeParamsB: 70.6,
    numLayers: 80,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'qwen-2.5-72b',
    name: 'Qwen 2.5 72B Instruct',
    totalParamsB: 72.7,
    activeParamsB: 72.7,
    numLayers: 80,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'mistral-large-123b',
    name: 'Mistral Large 2 123B',
    totalParamsB: 123.0,
    activeParamsB: 123.0,
    numLayers: 88,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'qwen3-235b-a22b-moe',
    name: 'Qwen3 235B-A22B (MoE)',
    totalParamsB: 235.0,
    activeParamsB: 22.0,
    numLayers: 94,
    numKvHeads: 4,
    headDim: 128,
    isMoe: true,
    defaultContext: 16384,
  },
  {
    id: 'llama-3.1-405b',
    name: 'Llama 3.1 405B Instruct',
    totalParamsB: 405.0,
    activeParamsB: 405.0,
    numLayers: 126,
    numKvHeads: 8,
    headDim: 128,
    isMoe: false,
    defaultContext: 8192,
  },
  {
    id: 'deepseek-r1-671b-moe',
    name: 'DeepSeek-R1 671B (37B Active MoE, MLA)',
    totalParamsB: 671.0,
    activeParamsB: 37.0,
    numLayers: 61,
    numKvHeads: 1,
    headDim: 576,
    mlaMbPerToken: 0.07,
    isMoe: true,
    defaultContext: 16384,
  },
];

export const QUANT_PRESETS = [
  {
    id: 'Q2_K',
    label: 'GGUF Q2_K',
    format: 'GGUF',
    bpw: 3.35,
    pplDelta: 0.67,
    qualityTier: 'Experimental',
    efficiencyMult: 0.72,
    notes: 'Noticeable reasoning degradation; use only for extreme VRAM constraints.',
  },
  {
    id: 'IQ3_XS',
    label: 'GGUF IQ3_XS (imatrix)',
    format: 'GGUF',
    bpw: 3.30,
    pplDelta: 0.26,
    qualityTier: 'Compact',
    efficiencyMult: 0.70,
    notes: 'Importance-matrix 3-bit quant; beats Q2_K in quality at similar size.',
  },
  {
    id: 'Q3_K_M',
    label: 'GGUF Q3_K_M',
    format: 'GGUF',
    bpw: 3.91,
    pplDelta: 0.24,
    qualityTier: 'Usable',
    efficiencyMult: 0.74,
    notes: 'Fits 70B models on 40–48GB rigs with generous context.',
  },
  {
    id: 'IQ4_XS',
    label: 'GGUF IQ4_XS (imatrix)',
    format: 'GGUF',
    bpw: 4.25,
    pplDelta: 0.11,
    qualityTier: 'Sweet Spot (Tight)',
    efficiencyMult: 0.73,
    notes: 'Ideal 4-bit imatrix choice when Q4_K_M slightly overflows VRAM.',
  },
  {
    id: 'Q4_K_M',
    label: 'GGUF Q4_K_M',
    format: 'GGUF',
    bpw: 4.85,
    pplDelta: 0.05,
    qualityTier: 'Gold Standard',
    efficiencyMult: 0.77,
    notes: 'Default community recommendation: ~99% FP16 quality at ~30% VRAM.',
  },
  {
    id: 'Q5_K_M',
    label: 'GGUF Q5_K_M',
    format: 'GGUF',
    bpw: 5.69,
    pplDelta: 0.014,
    qualityTier: 'Near-Lossless',
    efficiencyMult: 0.77,
    notes: 'Preferred for coding & strict JSON/tool-calling tasks when VRAM permits.',
  },
  {
    id: 'Q6_K',
    label: 'GGUF Q6_K',
    format: 'GGUF',
    bpw: 6.57,
    pplDelta: 0.004,
    qualityTier: 'Virtually Lossless',
    efficiencyMult: 0.78,
    notes: 'Indistinguishable from FP16 in most benchmarks.',
  },
  {
    id: 'Q8_0',
    label: 'GGUF Q8_0',
    format: 'GGUF',
    bpw: 8.50,
    pplDelta: 0.0004,
    qualityTier: 'Reference 8-bit',
    efficiencyMult: 0.79,
    notes: 'Zero measurable perplexity loss; halves memory vs FP16.',
  },
  {
    id: 'EXL2_3.0bpw',
    label: 'EXL2 3.0 bpw',
    format: 'EXL2',
    bpw: 3.05,
    pplDelta: 0.29,
    qualityTier: 'EXL2 Compact',
    efficiencyMult: 0.83,
    notes: 'Fast NVIDIA CUDA kernels; squeezes 70B onto 32GB (RTX 5090) at low context.',
  },
  {
    id: 'EXL2_4.0bpw',
    label: 'EXL2 4.0 bpw',
    format: 'EXL2',
    bpw: 4.05,
    pplDelta: 0.08,
    qualityTier: 'EXL2 Sweet Spot',
    efficiencyMult: 0.85,
    notes: 'Fastest single/dual-GPU NVIDIA format for 70B on 48GB VRAM.',
  },
  {
    id: 'EXL2_5.0bpw',
    label: 'EXL2 5.0 bpw',
    format: 'EXL2',
    bpw: 5.05,
    pplDelta: 0.025,
    qualityTier: 'EXL2 High Fidelity',
    efficiencyMult: 0.85,
    notes: 'High-accuracy CUDA inference with ~10–15% higher tok/s than GGUF.',
  },
  {
    id: 'EXL2_6.0bpw',
    label: 'EXL2 6.0 bpw',
    format: 'EXL2',
    bpw: 6.05,
    pplDelta: 0.007,
    qualityTier: 'EXL2 Near-Lossless',
    efficiencyMult: 0.84,
    notes: 'Best quality-to-speed ratio on 24GB–64GB NVIDIA workstations.',
  },
  {
    id: 'FP8',
    label: 'FP8 (vLLM / TRT-LLM)',
    format: 'FP8',
    bpw: 8.20,
    pplDelta: 0.001,
    qualityTier: 'Datacenter FP8',
    efficiencyMult: 0.84,
    notes: 'Native FP8 Tensor Core throughput on Ada, Hopper & Blackwell GPUs.',
  },
  {
    id: 'FP16',
    label: 'FP16 / BF16',
    format: 'FP16',
    bpw: 16.0,
    pplDelta: 0.0,
    qualityTier: 'Full Precision',
    efficiencyMult: 0.80,
    notes: 'Unquantized reference weights for fine-tuning and baseline evals.',
  },
];

export const KV_QUANT_PRESETS = {
  FP16: { id: 'FP16', label: 'FP16 (Default)', bytesPerElem: 2.0 },
  Q8_0: { id: 'Q8_0', label: 'Q8_0 (~50% KV savings)', bytesPerElem: 1.06 },
  Q4_0: { id: 'Q4_0', label: 'Q4_0 (~72% KV savings)', bytesPerElem: 0.56 },
};

const BYTES_PER_GIB = 1024 ** 3;

export function getHardwareById(id) {
  return HARDWARE_PROFILES.find((h) => h.id === id) || HARDWARE_PROFILES[0];
}

export function getModelById(id) {
  return MODEL_PRESETS.find((m) => m.id === id) || MODEL_PRESETS[4];
}

export function getQuantById(id) {
  return QUANT_PRESETS.find((q) => q.id === id) || QUANT_PRESETS[4];
}

function clampNum(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/**
 * Estimates VRAM breakdown (weights, KV cache, runtime overhead) in GiB.
 */
export function estimateVramBreakdown({
  modelId = 'llama-3.3-70b',
  customParamsB = null,
  customActiveParamsB = null,
  quantId = 'Q4_K_M',
  contextLength = 8192,
  batchSize = 1,
  kvQuantId = 'FP16',
} = {}) {
  const baseModel = getModelById(modelId);
  const quant = getQuantById(quantId);
  const kvQuant = KV_QUANT_PRESETS[kvQuantId] || KV_QUANT_PRESETS.FP16;

  const totalParamsB = customParamsB != null && Number(customParamsB) > 0
    ? clampNum(customParamsB, 0.5, 2000, baseModel.totalParamsB)
    : baseModel.totalParamsB;

  const activeParamsB = customActiveParamsB != null && Number(customActiveParamsB) > 0
    ? clampNum(customActiveParamsB, 0.5, totalParamsB, Math.min(baseModel.activeParamsB, totalParamsB))
    : (customParamsB != null && Number(customParamsB) > 0 ? totalParamsB : baseModel.activeParamsB);

  const ctx = clampNum(contextLength, 512, 1048576, baseModel.defaultContext || 8192);
  const batch = clampNum(batchSize, 1, 64, 1);

  const weightsGb = (totalParamsB * 1e9 * (quant.bpw / 8)) / BYTES_PER_GIB;
  const activeWeightsGb = (activeParamsB * 1e9 * (quant.bpw / 8)) / BYTES_PER_GIB;

  let kvCacheGb;
  if (baseModel.mlaMbPerToken && customParamsB == null) {
    const kvRatio = kvQuant.bytesPerElem / 2.0;
    kvCacheGb = (baseModel.mlaMbPerToken * ctx * batch * kvRatio) / 1024;
  } else {
    const numLayers = customParamsB != null
      ? Math.max(16, Math.round(Math.pow(totalParamsB, 0.38) * 16))
      : baseModel.numLayers;
    const numKvHeads = baseModel.numKvHeads || 8;
    const headDim = baseModel.headDim || 128;
    const kvBytes = 2 * numLayers * numKvHeads * headDim * kvQuant.bytesPerElem * ctx * batch;
    kvCacheGb = kvBytes / BYTES_PER_GIB;
  }

  // Runtime activation buffers + CUDA/Metal graph overhead
  const runtimeOverheadGb = 0.55 + Math.min(3.5, weightsGb * 0.025) + (batch - 1) * 0.18;
  const totalVramGb = weightsGb + kvCacheGb + runtimeOverheadGb;

  return {
    modelName: customParamsB != null ? `Custom ${totalParamsB}B Model` : baseModel.name,
    totalParamsB,
    activeParamsB,
    isMoe: activeParamsB < totalParamsB * 0.9,
    quantId: quant.id,
    quantLabel: quant.label,
    quantFormat: quant.format,
    bpw: quant.bpw,
    kvQuantId: kvQuant.id,
    contextLength: ctx,
    batchSize: batch,
    weightsGb: round2(weightsGb),
    activeWeightsGb: round2(activeWeightsGb),
    kvCacheGb: round2(kvCacheGb),
    runtimeOverheadGb: round2(runtimeOverheadGb),
    totalVramGb: round2(totalVramGb),
  };
}

/**
 * Estimates VRAM fit, decode tok/s, prompt prefill tok/s, max context, and energy economics.
 */
export function estimateHardwareRun({
  hardwareId = 'rtx-5090-32gb',
  modelId = 'llama-3.3-70b',
  customParamsB = null,
  customActiveParamsB = null,
  quantId = 'Q4_K_M',
  contextLength = 8192,
  batchSize = 1,
  kvQuantId = 'FP16',
  systemRamBandwidthGbs = 80,
  electricityRateUsdKwh = 0.15,
} = {}) {
  const hw = getHardwareById(hardwareId);
  const quant = getQuantById(quantId);
  const vram = estimateVramBreakdown({
    modelId,
    customParamsB,
    customActiveParamsB,
    quantId,
    contextLength,
    batchSize,
    kvQuantId,
  });

  const usableVramGb = round2(hw.vramGb * hw.usableMemRatio);
  const headroomGb = round2(usableVramGb - vram.totalVramGb);

  // Format compatibility warnings
  const warnings = [];
  if (quant.format === 'EXL2' && !hw.supportsExl2) {
    warnings.push(`${hw.shortName} uses Apple Metal/MLX (no CUDA); switch EXL2 to GGUF or MLX.`);
  }
  if (quant.format === 'FP8' && !hw.supportsFp8) {
    warnings.push(`${hw.shortName} lacks native FP8 Tensor Cores; FP8 will dequantize to FP16.`);
  }

  let fitStatus = 'fits_vram';
  let gpuOffloadPct = 100;
  if (vram.totalVramGb <= usableVramGb) {
    fitStatus = 'fits_vram';
    gpuOffloadPct = 100;
  } else if (hw.vendor === 'NVIDIA' && vram.totalVramGb <= usableVramGb * 2.0) {
    fitStatus = 'partial_offload';
    gpuOffloadPct = Math.max(10, Math.round((usableVramGb / vram.totalVramGb) * 100));
    warnings.push(`Exceeds usable VRAM (${usableVramGb} GB): ~${100 - gpuOffloadPct}% layers spill to CPU RAM via PCIe.`);
  } else {
    fitStatus = 'oom';
    gpuOffloadPct = Math.max(0, Math.round((usableVramGb / vram.totalVramGb) * 100));
  }

  // Effective memory bandwidth calculation
  let baseEfficiency = quant.efficiencyMult;
  if (hw.vendor === 'Apple') {
    baseEfficiency = Math.min(baseEfficiency, 0.74);
  }
  if (hw.gpuCount > 1) {
    // Tensor-parallel communication overhead across 2 GPUs
    const tpScale = hw.architecture.includes('NVLink') ? 0.88 : 0.81;
    baseEfficiency *= tpScale;
  }
  if (quant.format === 'FP8' && !hw.supportsFp8) {
    baseEfficiency *= 0.65;
  }

  const gpuEffectiveBw = hw.bandwidthGbs * baseEfficiency;
  const cpuRamBw = clampNum(systemRamBandwidthGbs, 25, 400, 80) * 0.55;

  let effectiveBwGbs = gpuEffectiveBw;
  if (fitStatus === 'partial_offload') {
    const gpuFrac = gpuOffloadPct / 100;
    const cpuFrac = 1 - gpuFrac;
    // Harmonic mean captures PCIe + CPU RAM bottleneck during sequential layer decode
    effectiveBwGbs = 1 / (gpuFrac / gpuEffectiveBw + cpuFrac / cpuRamBw);
  } else if (fitStatus === 'oom') {
    effectiveBwGbs = 0;
  }

  // Bytes read per generated token (active weights + ~50% average KV cache fill)
  const gbReadPerToken = Math.max(0.15, vram.activeWeightsGb + vram.kvCacheGb * 0.5);

  // Batch scaling: total throughput increases sub-linearly with batch size; per-user drops
  const totalBatchMult = vram.batchSize > 1 ? Math.pow(vram.batchSize, 0.68) : 1.0;
  const totalGenTokPerSec = fitStatus === 'oom'
    ? 0
    : round1((effectiveBwGbs / gbReadPerToken) * totalBatchMult);
  const perUserTokPerSec = fitStatus === 'oom'
    ? 0
    : round1(totalGenTokPerSec / vram.batchSize);

  // Prompt prefill throughput (compute-bound: 2 * activeParamsB FLOPs/tok)
  const computeUtil = hw.vendor === 'Apple' ? 0.32 : (hw.tier === 'datacenter' ? 0.52 : 0.44);
  const effectiveTflops = hw.fp16Tflops * computeUtil * (quant.format === 'FP8' && hw.supportsFp8 ? 1.55 : 1.0);
  const prefillTokPerSec = fitStatus === 'oom'
    ? 0
    : Math.round((effectiveTflops * 1000) / (2 * vram.activeParamsB) * (fitStatus === 'partial_offload' ? 0.35 : 1.0));

  // Estimate max context length that still fits in VRAM for this quant & batch
  const kvGbPer1k = vram.kvCacheGb / (vram.contextLength / 1000);
  const remainingForKv = usableVramGb - vram.weightsGb - vram.runtimeOverheadGb;
  const maxContextTokens = remainingForKv > 0 && kvGbPer1k > 0
    ? Math.min(1048576, Math.floor((remainingForKv / kvGbPer1k) * 1000 / 512) * 512)
    : 0;

  // Power & cost per 1M generated tokens (electricity only)
  const activeWatts = Math.round(hw.tdpWatts * (fitStatus === 'partial_offload' ? 0.55 : 0.82));
  const tokPerWatt = activeWatts > 0 && totalGenTokPerSec > 0 ? round2(totalGenTokPerSec / activeWatts) : 0;
  const kwhPer1MTokens = totalGenTokPerSec > 0
    ? (1_000_000 / totalGenTokPerSec / 3600) * (activeWatts / 1000)
    : 0;
  const electricityCostPer1MTokensUsd = round4(kwhPer1MTokens * clampNum(electricityRateUsdKwh, 0.01, 1.0, 0.15));

  // Recommended inference engine
  let recommendedEngine = 'llama.cpp / Ollama';
  if (hw.vendor === 'Apple') {
    recommendedEngine = 'MLX-LM / llama.cpp (Metal)';
  } else if (quant.format === 'EXL2') {
    recommendedEngine = 'ExLlamaV2 / TabbyAPI';
  } else if (quant.format === 'FP8' || hw.tier === 'datacenter') {
    recommendedEngine = 'vLLM / SGLang / TensorRT-LLM';
  }

  return {
    hardware: hw,
    vram,
    usableVramGb,
    headroomGb,
    fitStatus,
    gpuOffloadPct,
    perUserTokPerSec,
    totalGenTokPerSec,
    prefillTokPerSec,
    maxContextTokens,
    activeWatts,
    tokPerWatt,
    electricityCostPer1MTokensUsd,
    tokPerSecPer1kUsd: hw.streetPriceUsd > 0 ? round2((totalGenTokPerSec / hw.streetPriceUsd) * 1000) : 0,
    recommendedEngine,
    warnings,
  };
}

/**
 * Ranks all 16 hardware profiles for a given model/quant/context workload.
 */
export function rankHardwareForWorkload(workload = {}) {
  const statusOrder = { fits_vram: 0, partial_offload: 1, oom: 2 };
  return HARDWARE_PROFILES.map((hw) =>
    estimateHardwareRun({ ...workload, hardwareId: hw.id })
  ).sort((a, b) => {
    const sDiff = statusOrder[a.fitStatus] - statusOrder[b.fitStatus];
    if (sDiff !== 0) return sDiff;
    return b.perUserTokPerSec - a.perUserTokPerSec;
  });
}

/**
 * Evaluates all 14 quantization presets for a given hardware + model.
 */
export function buildQuantizationMatrix({
  hardwareId = 'rtx-5090-32gb',
  modelId = 'llama-3.3-70b',
  contextLength = 8192,
  batchSize = 1,
  kvQuantId = 'FP16',
} = {}) {
  return QUANT_PRESETS.map((q) => {
    const run = estimateHardwareRun({
      hardwareId,
      modelId,
      quantId: q.id,
      contextLength,
      batchSize,
      kvQuantId,
    });
    return {
      quant: q,
      ...run,
    };
  });
}

/**
 * Finds the highest-quality quantization that fits 100% in VRAM on the selected hardware.
 */
export function findOptimalQuant({
  hardwareId = 'rtx-5090-32gb',
  modelId = 'qwen-2.5-32b',
  contextLength = 8192,
  kvQuantId = 'Q8_0',
} = {}) {
  const hw = getHardwareById(hardwareId);
  const matrix = buildQuantizationMatrix({ hardwareId, modelId, contextLength, kvQuantId });
  const fitting = matrix.filter((row) => {
    if (row.fitStatus !== 'fits_vram') return false;
    if (row.quant.format === 'EXL2' && !hw.supportsExl2) return false;
    if (row.quant.format === 'FP8' && !hw.supportsFp8) return false;
    return true;
  });
  if (!fitting.length) return null;
  // Lowest perplexity delta = highest fidelity
  fitting.sort((a, b) => a.quant.pplDelta - b.quant.pplDelta || b.perUserTokPerSec - a.perUserTokPerSec);
  return fitting[0];
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function round4(n) {
  return Math.round(n * 10000) / 10000;
}
