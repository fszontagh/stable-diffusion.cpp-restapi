// API Types
import { addBreadcrumb as sentryAddBreadcrumb } from '../services/sentry'

export interface QuantizationType {
  id: string
  name: string
  bits: number
}

export interface OptionsResponse {
  samplers: string[]
  schedulers: string[]
  quantization_types: QuantizationType[]
}

export interface LoadOptions {
  n_threads?: number
  flash_attn?: boolean
  /** Flash attention specifically for the diffusion model (UNet/DiT/Flux). */
  diffusion_flash_attn?: boolean
  sage_attn?: boolean                 // Native CUDA SageAttention (SM80+/CUDA 12+)
  conditioning_cache_size?: number    // LRU of prompt-encode results per loaded model; 0 disables (default 4)
  enable_mmap?: boolean
  vae_conv_direct?: boolean
  diffusion_conv_direct?: boolean
  /** "on" | "off" | "auto", optionally with module assignments ("auto,te=off"). Overrides the legacy flash flags. */
  flash_attn_mode?: string
  /** "on" | "off" | "auto", optionally with diffusion/vae/controlnet assignments. Overrides the legacy conv flags. */
  conv_direct_mode?: string
  /** Batch cond + uncond CFG into one UNet forward (default true). */
  batched_cfg?: boolean
  tae_preview_only?: boolean
  force_sdxl_vae_conv_scale?: boolean
  /**
   * Optional per-device GiB budget for managed weights and runner buffers.
   * 0 = no explicit budget (sd.cpp uses live free VRAM). Positive N caps
   * managed residency at N GiB. The old "-1 = auto" sentinel is gone.
   */
  max_vram?: number
  weight_type?: string
  tensor_type_rules?: string
  rng_type?: string
  sampler_rng_type?: string
  prediction?: string
  lora_apply_mode?: string
  // chroma_use_dit_mask / chroma_use_t5_mask / chroma_t5_mask_pad were
  // consolidated into `model_args` in leejet PR #1757 — one opaque
  // key=value string handed to the model parser.
  model_args?: string
  // VAE format override.
  vae_format?: 'auto' | 'flux' | 'sd3' | 'flux2' | 'wan'
  // circular_x / circular_y moved to GenerationParams in leejet PR #1748
  // (they now live on sd_img_gen_params_t + sd_vid_gen_params_t).

  // Compute backend override (replaces the old keep_clip_on_cpu /
  // keep_vae_on_cpu / keep_controlnet_on_cpu booleans). e.g.
  // "diffusion=cuda0,vae=cpu" pins the VAE to CPU while keeping diffusion on GPU.
  backend?: string
  // Parameter storage backend (replaces offload_to_cpu). Set to "*=cpu"
  // to keep all weights in host RAM and stream into VRAM on demand.
  params_backend?: string
  // Comma-separated host:port pairs for distributed-backend (rpc) workers.
  rpc_servers?: string
  // qwen_image_zero_cond_t consolidated into `model_args` in leejet PR #1757.

  // Prefetch-streamed segmented execution is the DEFAULT upstream now
  // (stream_layers was removed). These two switches opt out.
  disable_prefetch?: boolean
  disable_segmented_compute?: boolean
  // Pre-load all params into the params backend at model-load time instead of
  // lazily on first use (leejet PR #1687). Restapi defaults to true.
  eager_load?: boolean
}

export interface MemoryInfo {
  total_bytes: number
  used_bytes: number
  free_bytes: number
  total_mb: number
  used_mb: number
  free_mb: number
  usage_percent: number
}

export interface GpuMemoryInfo extends MemoryInfo {
  available: boolean
  name: string
}

export interface ProcessMemoryInfo {
  rss_bytes: number
  virtual_bytes: number
  rss_mb: number
  virtual_mb: number
}

export interface MemoryResponse {
  system: MemoryInfo
  process: ProcessMemoryInfo
  gpu: GpuMemoryInfo
}

export interface HealthResponse {
  status: string
  version: string
  git_commit: string
  model_loaded: boolean
  model_loading: boolean
  loading_model_name: string | null
  loading_step: number | null
  loading_total_steps: number | null
  last_error: string | null
  model_name: string | null
  model_type: string | null
  model_architecture: string | null
  loaded_components: {
    vae: string | null
    clip_l: string | null
    clip_g: string | null
    t5xxl: string | null
    controlnet: string | null
    ip_adapter: string | null
    llm: string | null
    llm_vision: string | null
    tokenizer?: string | null
  }
  load_options?: LoadOptions
  // Server-authoritative capability flags for the loaded model.
  // All three are false when no model is loaded or during the loading window.
  supports_image_generation?: boolean
  supports_video_generation?: boolean
  // True when the model takes ref_images as conditioning (Flux Kontext, Krea2,
  // Fibo 2.0 Edit Turbo…). Distinct from img2img init_image strength editing.
  supports_ref_image_conditioning?: boolean
  upscaler_loaded: boolean
  upscaler_name: string | null
  ws_enabled?: boolean
  memory?: MemoryResponse
  features?: {
    mcp?: boolean
    /**
     * True when the binary was built with -DSD_SEFI_IMAGE=ON against the
     * fork's `feat/sefi-image-prototype` branch (leejet PR #1707). The
     * underlying sd.cpp can detect+serve the SeFi-Image architecture when
     * this is true. Local-test only until the PR merges upstream.
     */
    sefi_image?: boolean
    /** IP-Adapter (leejet PR #1803/#1815/#1824/#1839). Both classic + Plus/Resampler variants. */
    ip_adapter?: boolean
    ip_adapter_plus?: boolean
    auth_required?: boolean
  }
}

export interface ModelInfo {
  name: string
  type: string
  file_extension: string
  size_bytes: number
  hash: string | null
  is_loaded?: boolean
  is_directory?: boolean     // sharded HF folder (name ends with '/')
}

export interface ModelsResponse {
  checkpoints: ModelInfo[]
  diffusion_models: ModelInfo[]
  vae: ModelInfo[]
  loras: ModelInfo[]
  clip: ModelInfo[]
  t5: ModelInfo[]
  controlnets: ModelInfo[]
  ip_adapters: ModelInfo[]
  llm: ModelInfo[]
  esrgan: ModelInfo[]
  taesd: ModelInfo[]
  motion_modules: ModelInfo[]
  adetailers: ModelInfo[]
  tokenizers?: ModelInfo[]            // external tokenizer.json files under the LLM dir
  embeddings: ModelInfo[]
  loaded_model: string | null
  loaded_model_type: string | null
  applied_filters?: {
    type?: string
    search?: string
    extension?: string
  }
}

export interface AdetailerParams {
  detector: string
  image_base64: string
  prompt: string
  negative_prompt?: string
  extra_ad_args?: string
  inpaint_params?: Record<string, unknown>
}

export interface LoadModelParams {
  model_name: string
  model_type?: 'checkpoint' | 'diffusion'
  vae?: string
  clip_l?: string
  clip_g?: string
  clip_vision?: string
  t5xxl?: string
  controlnet?: string | null
  ip_adapter?: string | null
  motion_module?: string | null
  llm?: string
  llm_vision?: string
  tokenizer?: string                  // external tokenizer.json (LLaDA-Image, Ming-Image, PiD, Lens)
  embeddings_connectors?: string      // LTXAV / LLaDA connectors file (resolved from the T5 dir)
  audio_vae?: string                  // LTXAV audio VAE (resolved from the VAE dir)
  uncond_diffusion_model?: string     // Ideogram-4 unconditional model (diffusion dir)
  taesd?: string
  high_noise_diffusion_model?: string
  photo_maker?: string
  options?: LoadOptions
}

export interface GenerationParams {
  prompt: string
  // Optional display title attached to the queue job. Stored on the
  // QueueItem (not on params) and surfaced in the WebUI Queue card.
  title?: string
  negative_prompt?: string
  width?: number
  height?: number
  steps?: number
  cfg_scale?: number
  /** Image CFG (sd_guidance_params_t.img_cfg). -1 = inherit cfg_scale. */
  img_cfg_scale?: number
  distilled_guidance?: number
  eta?: number
  shifted_timestep?: number
  /** Pass-through key=value list for sd.cpp's sample arg parser (model-specific knobs) */
  extra_sample_args?: string
  seed?: number
  sampler?: string
  scheduler?: string
  batch_count?: number
  clip_skip?: number
  slg_scale?: number
  skip_layers?: number[]
  slg_start?: number
  slg_end?: number
  custom_sigmas?: number[] | string  // list, comma string, or preset name (qwen-image-2.1-turbo)
  ref_images?: string[]
  ref_image_args?: string
  image_preprocess?: string
  control_image_base64?: string
  control_strength?: number
  /** IP-Adapter reference image (leejet PR #1803 etc.). Requires ip_adapter loaded on the model. */
  ip_adapter_image_base64?: string
  ip_adapter_strength?: number
  vae_tiling?: boolean
  vae_tile_size_x?: number
  vae_tile_size_y?: number
  vae_tile_overlap?: number
  /** VAE tile width as fraction of image (0 = use absolute tile_size_x) */
  vae_tile_rel_size_x?: number
  /** VAE tile height as fraction of image (0 = use absolute tile_size_y) */
  vae_tile_rel_size_y?: number
  /** Cache acceleration mode: easycache, ucache, dbcache, taylorseer, cache_dit, spectrum (empty = disabled) */
  cache_mode?: string
  easycache?: boolean              // deprecated, use cache_mode
  easycache_threshold?: number
  easycache_start?: number
  easycache_end?: number
  /** TaylorSeer: derivative order (typically 2-4) */
  taylorseer_n_derivatives?: number
  /** TaylorSeer: predict-every-N-steps interval (0 = adaptive) */
  taylorseer_skip_interval?: number
  spectrum_w?: number
  spectrum_m?: number
  spectrum_lam?: number
  spectrum_window_size?: number
  spectrum_flex_window?: number
  spectrum_warmup_steps?: number
  spectrum_stop_percent?: number
  pm_id_images?: string[]
  pm_id_embed_path?: string
  pm_style_strength?: number
  /** PuLID-Flux identity embedding path. Requires pulid_weights loaded on the model. */
  pulid_id_embedding_path?: string
  /** PuLID-Flux identity weight */
  pulid_id_weight?: number
  // Built-in hi-res-fix (sd_hires_params_t) — distinct from the post-gen ESRGAN
  // upscale flag below. Enables sd.cpp's native two-pass refine.
  hires_enabled?: boolean
  /** Hires upscaler: none, latent, latent_nearest, latent_nearest_exact, latent_antialiased,
   *  latent_bicubic, latent_bicubic_antialiased, lanczos, nearest, model */
  hires_upscaler?: string
  /** Upscaler model path (when hires_upscaler='model') */
  hires_model_path?: string
  hires_scale?: number
  /** Hires target width (0 = derive from scale) */
  hires_target_width?: number
  /** Hires target height (0 = derive from scale) */
  hires_target_height?: number
  /** Hires sampling steps (0 = inherit main steps) */
  hires_steps?: number
  hires_denoising_strength?: number
  hires_upscale_tile_size?: number
  // Circular RoPE / tileable position embeddings (leejet PR #1748 — moved
  // from load-time to per-generation). Toggling no longer requires a
  // model unload+reload cycle.
  circular_x?: boolean
  circular_y?: boolean
  // Qwen-Image layered rendering (leejet PR #1119; image path only).
  qwen_image_layers?: number
  upscale?: boolean
  upscale_repeats?: number
  upscale_auto_unload?: boolean

  // When true, prompt is parsed for {a|b|c} / {N$$a|b|c} dynamic-prompts
  // syntax and expanded into multiple queue items sharing a variation_group_id.
  // The response then contains group_id + job_ids[] instead of a single job_id.
  expand_prompt?: boolean
}

export interface Img2ImgParams extends GenerationParams {
  init_image_base64: string
  strength?: number
  mask_image_base64?: string
}

export interface RefVideoParam {
  /** Reference video frames as base64-encoded image strings. */
  frames: string[]
  /** Frames per second (default 24). */
  fps: number
  /** Optional base64-encoded WAV audio track (mono/stereo PCM). */
  audio_wav_base64?: string
}

export interface Txt2VidParams extends GenerationParams {
  video_frames?: number
  fps?: number
  flow_shift?: number
  init_image_base64?: string
  end_image_base64?: string
  strength?: number
  control_frames?: string[]
  /** Reference images (Hunyuan-family video models) as base64 strings. */
  ref_images?: string[]
  /** Reference videos - each entry is { frames: base64[], fps, audio_wav_base64? } */
  ref_videos?: RefVideoParam[]
  /** Reference audios - each entry is a base64-encoded WAV file. */
  ref_audios?: string[]
  // High-noise pass (MoE models like Wan2.2) — full sd_sample_params_t parity
  high_noise_steps?: number
  high_noise_cfg_scale?: number
  /** Image CFG for high-noise phase (-1 = inherit high_noise_cfg_scale) */
  high_noise_img_cfg?: number
  high_noise_sampler?: string
  /** Scheduler for high-noise phase (empty = inherit main) */
  high_noise_scheduler?: string
  high_noise_eta?: number
  high_noise_shifted_timestep?: number
  /** Flow shift for high-noise phase (0 = inherit main flow_shift) */
  high_noise_flow_shift?: number
  /** Pass-through key=value sample args for high-noise phase */
  high_noise_extra_sample_args?: string
  high_noise_custom_sigmas?: number[]
  high_noise_distilled_guidance?: number
  high_noise_slg_scale?: number
  high_noise_skip_layers?: number[]
  high_noise_slg_start?: number
  high_noise_slg_end?: number
  moe_boundary?: number
  vace_strength?: number
}

export interface UpscaleParams {
  image_base64: string
  title?: string
  upscale_factor?: number
  tile_size?: number
  repeats?: number
}

export interface LoadUpscalerParams {
  model_name: string
  n_threads?: number
  tile_size?: number
}

export interface ConvertParams {
  input_path: string
  output_type: string
  title?: string
  model_type?: string
  output_path?: string
  vae_path?: string
  tensor_type_rules?: string
}

export interface ConvertResponse extends JobSubmitResponse {
  output_path: string
}

export interface JobProgress {
  step: number              // Current step (raw from sd.cpp callback) or percent for downloads
  total_steps: number       // Total steps (raw from sd.cpp callback) or 100 for downloads
  // Populated by model_download jobs so the queue UI can show
  // "N MB / M MB (P%)" instead of only a percent. Zero when not a
  // download or when the size isn't yet known.
  bytes_done?: number
  bytes_total?: number
}

export interface JobModelSettings {
  model_loaded: boolean
  model_name: string | null
  model_type: string | null
  model_architecture: string | null
  loaded_components: {
    vae: string | null
    clip_l: string | null
    clip_g: string | null
    t5xxl: string | null
    controlnet: string | null
    ip_adapter: string | null
    llm: string | null
    llm_vision: string | null
    tokenizer?: string | null
  }
  load_options?: LoadOptions
  upscaler_loaded: boolean
  upscaler_name: string | null
}

export interface Job {
  job_id: string
  type: 'txt2img' | 'img2img' | 'txt2vid' | 'upscale' | 'convert' | 'model_download' | 'model_hash'
  status: 'pending' | 'waiting' | 'processing' | 'completed' | 'failed' | 'cancelled' | 'deleted'
  progress: JobProgress
  created_at: string
  started_at?: string
  completed_at?: string
  deleted_at?: string          // When item was soft-deleted (only for deleted items)
  previous_status?: string     // Status before deletion (only for deleted items)
  outputs: string[]
  params?: Record<string, unknown>
  model_settings?: JobModelSettings
  error?: string
  linked_job_id?: string
  title?: string
  output_dir?: string          // Job folder relative to /output/ (source.png, mask.png, ...)
}

// Folder of a job under /output/. The output path template can put it
// anywhere (e.g. {date}/{job_id}), so never assume it is just the job id.
// Jobs from before output_dir existed fall back to their first output's folder.
export function jobDir(job: Pick<Job, 'job_id' | 'outputs' | 'output_dir'>): string {
  if (job.output_dir) return job.output_dir
  const first = job.outputs?.[0]
  if (first && first.includes('/')) return first.slice(0, first.lastIndexOf('/'))
  return job.job_id
}

export interface RecycleBinResponse {
  success: boolean
  enabled: boolean
  retention_minutes: number
  count: number
  items: Job[]
}

export interface RecycleBinSettings {
  enabled: boolean
  retention_minutes: number
}

export interface QueueDateGroup {
  date: string           // YYYY-MM-DD
  label: string          // "Today", "Yesterday", "Dec 21, 2025"
  timestamp: number      // Start of day timestamp
  count: number          // Total items in this date group
  items: Job[]
}

export interface QueueResponse {
  pending_count: number
  processing_count: number
  completed_count: number
  failed_count: number
  total_count: number
  filtered_count?: number
  items?: Job[]
  // Grouped response
  groups?: QueueDateGroup[]
  group_by?: 'date'
  // Pagination
  offset?: number
  limit: number
  page?: number
  total_pages?: number
  has_more: boolean
  has_prev?: boolean
  newest_timestamp?: number
  oldest_timestamp?: number
  all_titles?: string[]
  applied_filters?: {
    status?: string
    type?: string
    search?: string
    architecture?: string
    titles?: string[]
  }
}

export interface QueueFilters {
  status?: string
  type?: string
  search?: string
  architecture?: string   // Filter by model architecture (case-insensitive partial match)
  titles?: string[]       // Exact-match title membership (multi-select). Empty array = no title filter.
  limit?: number
  offset?: number
  page?: number           // Page number (1-based)
  group_by?: 'date'       // Group jobs by date
  before?: number         // Timestamp for cursor-based pagination
  after?: number          // Timestamp for cursor-based pagination
}

export interface JobSubmitResponse {
  // Single-job submission: job_id present, group_id/job_ids absent.
  // Expansion submission: group_id + job_ids present, top-level job_id absent.
  // Callers should branch on whichever is set. The "first job" is
  // job_id ?? job_ids?.[0] when a single ID is needed (e.g., for cooldown).
  job_id?: string
  status: string
  position: number

  // Set only when the request used expand_prompt: true.
  group_id?: string
  variation_count?: number
  job_ids?: string[]
}

export interface ModelHashResponse {
  model_name: string
  model_type: string
  hash: string
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface CacheEntry<T> {
  data: T
  timestamp: number
  ttl: number
}

interface RetryOptions {
  maxRetries?: number
  retryDelay?: number
  retryableStatuses?: number[]
}

class ApiClient {
  private baseUrl: string
  private pendingRequests = new Map<string, Promise<unknown>>()
  private responseCache = new Map<string, CacheEntry<unknown>>()
  private readonly DEFAULT_TTL = 30000 // 30 seconds default cache TTL
  private readonly DEFAULT_MAX_RETRIES = 3
  private readonly DEFAULT_RETRY_DELAY = 1000 // 1 second
  private readonly RETRYABLE_STATUS_CODES = [408, 429, 500, 502, 503, 504] // Request timeout, rate limit, server errors

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl
  }

  private getRequestKey(method: string, endpoint: string, data?: unknown): string {
    return `${method}:${endpoint}:${JSON.stringify(data || '')}`
  }

  private getCacheEntry<T>(key: string): T | null {
    const entry = this.responseCache.get(key) as CacheEntry<T> | undefined
    if (!entry) return null

    const now = Date.now()
    if (now - entry.timestamp > entry.ttl) {
      this.responseCache.delete(key)
      return null
    }

    return entry.data
  }

  private setCacheEntry<T>(key: string, data: T, ttl: number = this.DEFAULT_TTL): void {
    this.responseCache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  clearCache(): void {
    this.responseCache.clear()
  }

  /** Drop the cached GET responses for one endpoint (any query string). */
  invalidateCache(endpoint: string): void {
    for (const key of this.responseCache.keys()) {
      if (key.startsWith(`GET:${endpoint}:`) || key.startsWith(`GET:${endpoint}?`)) {
        this.responseCache.delete(key)
      }
    }
  }

  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  private async retryRequest<T>(
    fn: () => Promise<T>,
    options: RetryOptions = {}
  ): Promise<T> {
    const {
      maxRetries = this.DEFAULT_MAX_RETRIES,
      retryDelay = this.DEFAULT_RETRY_DELAY,
      retryableStatuses = this.RETRYABLE_STATUS_CODES
    } = options

    let lastError: Error | null = null

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn()
      } catch (error) {
        lastError = error as Error

        // Don't retry if it's the last attempt
        if (attempt === maxRetries) {
          break
        }

        // Only retry on specific status codes or network errors
        if (error instanceof ApiError) {
          if (!retryableStatuses.includes(error.status)) {
            throw error
          }
        } else if (!(error instanceof Error && error.message.includes('Network'))) {
          throw error
        }

        // Exponential backoff: delay * (2 ^ attempt)
        const delay = retryDelay * Math.pow(2, attempt)
        console.log(`[API] Retry attempt ${attempt + 1}/${maxRetries} after ${delay}ms`)
        await this.sleep(delay)
      }
    }

    throw lastError
  }

  private async request<T>(method: string, endpoint: string, data?: unknown, cacheTtl?: number, retryOptions?: RetryOptions): Promise<T> {
    const requestKey = this.getRequestKey(method, endpoint, data)
    
    // Check cache for GET requests (only if cacheTtl is specified)
    if (method === 'GET' && cacheTtl !== undefined) {
      const cached = this.getCacheEntry<T>(requestKey)
      if (cached !== null) {
        console.log(`[API] Cache hit: ${requestKey}`)
        return cached
      }
    }
    
    // Check for duplicate requests (only for GET requests to avoid blocking mutations)
    if (method === 'GET' && this.pendingRequests.has(requestKey)) {
      console.log(`[API] Deduplicating request: ${requestKey}`)
      return this.pendingRequests.get(requestKey) as Promise<T>
    }

    // Add breadcrumb for Sentry
    if (typeof window !== 'undefined') {
      try {
        sentryAddBreadcrumb('api', `${method} ${endpoint}`, { data })
      } catch (e) {
        // Sentry not available, ignore
      }
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    }

    // Auth is via the sdcpp_auth HttpOnly cookie set by /auth/login.
    // `credentials: 'same-origin'` (default for same-origin requests in
    // modern browsers, but explicit here so it's obvious) ensures the
    // cookie tags along on every fetch.
    const options: RequestInit = { method, headers, credentials: 'same-origin' }

    if (data) {
      options.body = JSON.stringify(data)
    }

    // Create the request function (with retry support for GET requests)
    const makeRequest = async (): Promise<T> => {
      try {
        const response = await fetch(this.baseUrl + endpoint, options)
        const json = await response.json()

        if (!response.ok) {
          const error = new ApiError(json.error || 'Request failed', response.status)

          // 401: cookie expired/invalid (server restart wiped tokens, etc.)
          // Server-rendered /login page handles re-authentication. We just
          // bounce there with the current SPA route as ?redirect= so the
          // user lands where they were after signing in.
          if (response.status === 401 && !endpoint.startsWith('/auth/')) {
            if (typeof window !== 'undefined') {
              const currentPath = '/ui/' + window.location.hash.replace(/^#\/?/, '')
              window.location.replace(
                '/login?redirect=' + encodeURIComponent(currentPath))
            }
          }

          // Add error breadcrumb
          if (typeof window !== 'undefined') {
            try {
              sentryAddBreadcrumb('api-error', `${method} ${endpoint} failed`, {
                status: response.status,
                error: json.error
              })
            } catch (e) {
              // Sentry not available, ignore
            }
          }

          throw error
        }

        const result = json as T
        
        // Cache successful GET responses if cacheTtl is specified
        if (method === 'GET' && cacheTtl !== undefined) {
          this.setCacheEntry(requestKey, result, cacheTtl)
        }

        return result
      } catch (error) {
        // Re-throw ApiErrors as-is
        if (error instanceof ApiError) {
          throw error
        }
        
        // Wrap other errors
        throw new ApiError(
          error instanceof Error ? error.message : 'Network request failed',
          0
        )
      }
    }

    // Create the request promise with retry support
    const requestPromise = (async () => {
      try {
        // Only retry GET requests to avoid duplicate mutations
        if (method === 'GET' && retryOptions !== undefined) {
          return await this.retryRequest(makeRequest, retryOptions)
        }
        return await makeRequest()
      } finally {
        // Remove from pending requests after 5 seconds to prevent instant re-requests
        setTimeout(() => {
          this.pendingRequests.delete(requestKey)
        }, 5000)
      }
    })()

    // Store promise for GET requests only
    if (method === 'GET') {
      this.pendingRequests.set(requestKey, requestPromise)
    }

    return requestPromise
  }

  // Health
  async getHealth(): Promise<HealthResponse> {
    // Retry health checks with reduced retries (faster failure detection)
    return this.request<HealthResponse>('GET', '/health', undefined, undefined, { maxRetries: 2 })
  }

  // Memory status
  async getMemory(): Promise<MemoryResponse> {
    return this.request<MemoryResponse>('GET', '/memory', undefined, undefined, { maxRetries: 1 })
  }

  async getOptions(): Promise<OptionsResponse> {
    // Cache options for 5 minutes (rarely change), with retry
    return this.request<OptionsResponse>('GET', '/options', undefined, 300000, { maxRetries: 3 })
  }

  // Models
  async getModels(filters?: { type?: string; extension?: string; search?: string }): Promise<ModelsResponse> {
    const params = new URLSearchParams()
    if (filters?.type) params.append('type', filters.type)
    if (filters?.extension) params.append('extension', filters.extension)
    if (filters?.search) params.append('search', filters.search)
    const query = params.toString()
    // Cache models list for 1 minute (can change when models are loaded/downloaded), with retry
    return this.request<ModelsResponse>('GET', '/models' + (query ? '?' + query : ''), undefined, 60000, { maxRetries: 3 })
  }

  async loadModel(params: LoadModelParams): Promise<{ success: boolean; message: string; model_name: string; model_type: string; loaded_components: Record<string, string | null> }> {
    return this.request('POST', '/models/load', params)
  }

  async unloadModel(): Promise<{ success: boolean; message: string }> {
    return this.request('POST', '/models/unload', {})
  }

  // ControlNet hot-swap (sd_ctx_load_control_net upstream). Swap the
  // attached ControlNet without a full model reload.
  async hotLoadControlnet(controlnet: string): Promise<{ success: boolean; message: string }> {
    return this.request('POST', '/controlnet/load', { controlnet })
  }

  async hotUnloadControlnet(): Promise<{ success: boolean; message: string }> {
    return this.request('POST', '/controlnet/unload', {})
  }

  async getControlnetStatus(): Promise<{ loaded: boolean; name: string | null }> {
    return this.request('GET', '/controlnet/status')
  }

  // ADetailer face-fix pipeline (endpoint stub as of sd.cpp bump ea4e566;
  // full worker path pending).
  async runAdetailer(params: AdetailerParams): Promise<JobSubmitResponse> {
    return this.request('POST', '/adetailer', params)
  }

  async refreshModels(): Promise<{ success: boolean; message: string; models: ModelsResponse }> {
    return this.request('POST', '/models/refresh', {})
  }

  async getModelHash(modelType: string, modelName: string): Promise<ModelHashResponse> {
    return this.request('GET', `/models/hash/${modelType}/${encodeURIComponent(modelName)}`)
  }

  // Model Downloads
  async downloadModel(params: DownloadParams): Promise<DownloadResponse> {
    return this.request('POST', '/models/download', params)
  }

  async getCivitAIInfo(modelId: string): Promise<CivitAIModelInfo> {
    return this.request('GET', `/models/civitai/${encodeURIComponent(modelId)}`)
  }

  async getHuggingFaceInfo(repoId: string, filename: string, revision = 'main'): Promise<HuggingFaceModelInfo> {
    const params = new URLSearchParams({ repo_id: repoId, filename, revision })
    return this.request('GET', `/models/huggingface?${params}`)
  }

  async getModelPaths(): Promise<ModelPathsConfig> {
    return this.request('GET', '/models/paths')
  }

  /**
   * Upload a model file to the server (multipart/form-data).
   *
   * Uses XMLHttpRequest so we can surface real upload progress (fetch's
   * progress events fire on the response, not the request body).
   *
   * @param file       The File / Blob to upload
   * @param modelType  One of: checkpoint|diffusion|vae|lora|clip|t5|
   *                   embedding|controlnet|llm|esrgan|taesd
   * @param subfolder  Optional relative path under the model_type dir
   * @param onProgress Optional progress callback (loaded, total)
   * @param signal     Optional AbortSignal — aborting cancels the XHR
   */
  async uploadModel(
    file: File,
    modelType: string,
    subfolder?: string,
    onProgress?: (loaded: number, total: number) => void,
    signal?: AbortSignal
  ): Promise<UploadModelResponse> {
    return new Promise<UploadModelResponse>((resolve, reject) => {
      const form = new FormData()
      form.append('file', file, file.name)
      form.append('model_type', modelType)
      if (subfolder && subfolder.trim().length > 0) {
        form.append('subfolder', subfolder.trim())
      }

      const xhr = new XMLHttpRequest()
      xhr.open('POST', this.baseUrl + '/models/upload', true)

      // Attach bearer token the same way request() does.
      try {
        const token = localStorage.getItem('sdcpp_auth_token')
        if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
      } catch {
        // localStorage unavailable — proceed unauthenticated
      }

      if (onProgress) {
        xhr.upload.onprogress = (ev: ProgressEvent) => {
          if (ev.lengthComputable) {
            onProgress(ev.loaded, ev.total)
          }
        }
      }

      xhr.onload = () => {
        let parsed: unknown = null
        try { parsed = JSON.parse(xhr.responseText) } catch { /* non-JSON body */ }
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve((parsed ?? {}) as UploadModelResponse)
        } else {
          const msg = (parsed && typeof parsed === 'object' && parsed !== null
                       && 'error' in parsed && typeof (parsed as Record<string, unknown>).error === 'string')
            ? (parsed as Record<string, string>).error
            : ((parsed && typeof parsed === 'object' && parsed !== null
                && 'message' in parsed && typeof (parsed as Record<string, unknown>).message === 'string')
                ? (parsed as Record<string, string>).message
                : `Upload failed with status ${xhr.status}`)
          // Mirror the request() 401 handling so the user gets bounced to /login.
          if (xhr.status === 401) {
            try {
              localStorage.removeItem('sdcpp_auth_token')
              localStorage.removeItem('sdcpp_auth_expires_at')
              localStorage.removeItem('sdcpp_auth_username')
            } catch { /* private mode — ignore */ }
            if (typeof window !== 'undefined' &&
                !window.location.hash.startsWith('#/login')) {
              const dest = encodeURIComponent(window.location.hash.replace(/^#/, '') || '/')
              window.location.hash = `#/login?redirect=${dest}`
            }
          }
          reject(new ApiError(msg, xhr.status))
        }
      }
      xhr.onerror = () => reject(new ApiError('Network error during upload', 0))
      xhr.onabort = () => reject(new ApiError('Upload cancelled', 0))

      if (signal) {
        if (signal.aborted) {
          xhr.abort()
          return
        }
        signal.addEventListener('abort', () => xhr.abort(), { once: true })
      }

      xhr.send(form)
    })
  }

  // Architectures
  async getArchitectures(): Promise<ArchitecturesResponse> {
    // Cache architectures for 5 minutes (rarely change), with retry
    return this.request<ArchitecturesResponse>('GET', '/architectures', undefined, 300000, { maxRetries: 3 })
  }

  async detectArchitecture(modelName: string): Promise<ArchitectureDetectResponse> {
    const params = new URLSearchParams({ model: modelName })
    return this.request<ArchitectureDetectResponse>('GET', `/architectures/detect?${params}`)
  }

  async getOptionDescriptions(): Promise<OptionDescriptionsResponse> {
    // Cache option descriptions for 10 minutes (static content)
    return this.request<OptionDescriptionsResponse>('GET', '/options/descriptions', undefined, 600000, { maxRetries: 3 })
  }

  async getGenerationOptionDescriptions(): Promise<OptionDescriptionsResponse> {
    // Per-field documentation for /txt2img, /img2img, /txt2vid, /upscale.
    // Same shape as getOptionDescriptions() — Generate.vue uses it for tooltips.
    return this.request<OptionDescriptionsResponse>('GET', '/options/generation', undefined, 600000, { maxRetries: 3 })
  }

  // Generation
  async txt2img(params: GenerationParams): Promise<JobSubmitResponse> {
    return this.request('POST', '/txt2img', params)
  }

  async img2img(params: Img2ImgParams): Promise<JobSubmitResponse> {
    return this.request('POST', '/img2img', params)
  }

  async txt2vid(params: Txt2VidParams): Promise<JobSubmitResponse> {
    return this.request('POST', '/txt2vid', params)
  }

  async upscale(params: UpscaleParams): Promise<JobSubmitResponse> {
    return this.request('POST', '/upscale', params)
  }

  async convert(params: ConvertParams): Promise<ConvertResponse> {
    return this.request('POST', '/convert', params)
  }

  // Upscaler
  async loadUpscaler(params: LoadUpscalerParams): Promise<{ success: boolean; message: string; model_name: string; upscale_factor: number }> {
    return this.request('POST', '/upscaler/load', params)
  }

  async unloadUpscaler(): Promise<{ success: boolean; message: string }> {
    return this.request('POST', '/upscaler/unload', {})
  }

  // Queue
  async getQueue(filters?: QueueFilters): Promise<QueueResponse> {
    const params = new URLSearchParams()
    if (filters?.status && filters.status !== 'all') params.append('status', filters.status)
    if (filters?.type && filters.type !== 'all') params.append('type', filters.type)
    if (filters?.search) params.append('search', filters.search)
    if (filters?.titles && filters.titles.length > 0) params.append('titles', filters.titles.join(','))
    if (filters?.limit !== undefined) params.append('limit', String(filters.limit))
    if (filters?.offset !== undefined) params.append('offset', String(filters.offset))
    if (filters?.page !== undefined) params.append('page', String(filters.page))
    if (filters?.group_by) params.append('group_by', filters.group_by)
    if (filters?.before !== undefined) params.append('before', String(filters.before))
    if (filters?.after !== undefined) params.append('after', String(filters.after))
    const query = params.toString()
    return this.request<QueueResponse>('GET', '/queue' + (query ? '?' + query : ''))
  }

  async getJob(jobId: string): Promise<Job> {
    return this.request<Job>('GET', `/queue/${jobId}`)
  }

  async cancelJob(jobId: string): Promise<{ success: boolean; message: string }> {
    return this.request('DELETE', `/queue/${jobId}`)
  }

  async deleteJobs(jobIds: string[]): Promise<{ success: boolean; deleted: number; failed: number; total: number; failed_job_ids?: string[] }> {
    return this.request('DELETE', '/queue/jobs', { job_ids: jobIds })
  }

  // Recycle bin operations
  async getRecycleBin(): Promise<RecycleBinResponse> {
    return this.request('GET', '/queue/recycle-bin')
  }

  async restoreJob(jobId: string): Promise<{ success: boolean; message: string }> {
    return this.request('POST', `/queue/${jobId}/restore`)
  }

  async purgeJob(jobId: string): Promise<{ success: boolean; message: string }> {
    return this.request('DELETE', `/queue/${jobId}/purge`)
  }

  async clearRecycleBin(): Promise<{ success: boolean; purged: number; message: string }> {
    return this.request('DELETE', '/queue/recycle-bin')
  }

  async getRecycleBinSettings(): Promise<RecycleBinSettings> {
    return this.request('GET', '/settings/recycle-bin')
  }

  async getOutputSettings(preview?: string): Promise<OutputSettingsResponse> {
    const qs = preview !== undefined ? '?preview=' + encodeURIComponent(preview) : ''
    return this.request('GET', '/settings/output' + qs)
  }
  async setOutputSettings(s: Partial<{ output_group_folders: boolean; output_path_template: string }>): Promise<OutputSettingsResponse> {
    return this.request('PUT', '/settings/output', s)
  }

  // Restart a job by resubmitting with same params
  async restartJob(job: Job): Promise<JobSubmitResponse> {
    if (!job.params) {
      throw new ApiError('Job has no parameters to restart', 400)
    }
    switch (job.type) {
      case 'txt2img':
        return this.txt2img(job.params as unknown as GenerationParams)
      case 'img2img':
        return this.img2img(job.params as unknown as Img2ImgParams)
      case 'txt2vid':
        return this.txt2vid(job.params as unknown as Txt2VidParams)
      case 'upscale':
        return this.upscale(job.params as unknown as UpscaleParams)
      default:
        throw new ApiError(`Unknown job type: ${job.type}`, 400)
    }
  }

  // Preview settings
  async getPreviewSettings(): Promise<PreviewSettings> {
    return this.request('GET', '/preview/settings')
  }

  async updatePreviewSettings(settings: Partial<PreviewSettings>): Promise<PreviewSettingsUpdateResponse> {
    return this.request('PUT', '/preview/settings', settings)
  }

  // Auto-unload (Ollama-style idle timeout) settings
  async getAutoUnloadSettings(): Promise<AutoUnloadSettings> {
    return this.request('GET', '/settings/auto-unload')
  }

  async updateAutoUnloadSettings(settings: AutoUnloadSettings): Promise<AutoUnloadSettings> {
    return this.request('PUT', '/settings/auto-unload', settings)
  }

  // Assistant (LLM helper)
  async assistantChat(request: AssistantChatRequest): Promise<AssistantChatResponse> {
    return this.request('POST', '/assistant/chat', request)
  }

  /**
   * Stream assistant chat response via Server-Sent Events
   * Uses XHR with progress events for reliable streaming across browsers
   * @param request The chat request
   * @param callbacks Callbacks for streaming events
   * @returns Promise that resolves when streaming is complete
   */
  async assistantChatStream(
    request: AssistantChatRequest,
    callbacks: AssistantStreamCallbacks
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', this.baseUrl + '/assistant/chat/stream', true)
      xhr.setRequestHeader('Content-Type', 'application/json')

      let buffer = ''
      let lastProcessedIndex = 0

      // Process new data as it arrives
      const processNewData = () => {
        const newData = xhr.responseText.substring(lastProcessedIndex)
        lastProcessedIndex = xhr.responseText.length

        if (!newData) return

        buffer += newData

        // Parse SSE events from buffer
        const lines = buffer.split('\n')
        buffer = lines.pop() || '' // Keep incomplete line in buffer

        let currentEvent = ''
        for (const line of lines) {
          if (line.startsWith('event: ')) {
            currentEvent = line.slice(7)
          } else if (line.startsWith('data: ') && currentEvent) {
            try {
              const data = JSON.parse(line.slice(6))
              switch (currentEvent) {
                case 'content':
                  callbacks.onContent?.(data.content || '')
                  break
                case 'thinking':
                  callbacks.onThinking?.(data.content || '')
                  break
                case 'tool_call':
                  callbacks.onToolCall?.({
                    name: data.name,
                    parameters: data.parameters || {},
                    result: data.result,
                    executedOnBackend: data.executed_on_backend
                  })
                  break
                case 'done':
                  callbacks.onDone?.({
                    success: true,
                    message: data.message || '',
                    thinking: data.thinking,
                    actions: data.actions,
                    tool_calls: data.tool_calls
                  })
                  break
                case 'error':
                  callbacks.onError?.(data.error || 'Unknown streaming error', data.category)
                  break
              }
            } catch (e) {
              console.warn('Failed to parse SSE data:', line.slice(6))
            }
            currentEvent = ''
          }
        }
      }

      xhr.onprogress = processNewData

      xhr.onload = () => {
        processNewData() // Process any remaining data
        if (xhr.status === 200) {
          resolve()
        } else {
          callbacks.onError?.(`Request failed with status ${xhr.status}`)
          reject(new Error(`Request failed with status ${xhr.status}`))
        }
      }

      xhr.onerror = () => {
        callbacks.onError?.('Network error')
        reject(new Error('Network error'))
      }

      xhr.send(JSON.stringify(request))
    })
  }

  async getAssistantHistory(): Promise<AssistantHistoryResponse> {
    return this.request('GET', '/assistant/history')
  }

  async clearAssistantHistory(): Promise<{ success: boolean }> {
    return this.request('DELETE', '/assistant/history')
  }

  async getAssistantStatus(): Promise<AssistantStatusResponse> {
    return this.request('GET', '/assistant/status')
  }

  async getAssistantSettings(): Promise<AssistantSettings> {
    return this.request('GET', '/assistant/settings')
  }

  async updateAssistantSettings(settings: Partial<AssistantSettings>): Promise<AssistantSettingsUpdateResponse> {
    return this.request('PUT', '/assistant/settings', settings)
  }

  async getModelCapabilities(model?: string): Promise<ModelCapabilitiesResponse> {
    const params = new URLSearchParams()
    if (model) params.append('model', model)
    const query = params.toString()
    return this.request('GET', '/assistant/model-info' + (query ? '?' + query : ''))
  }

  // Settings (user preferences)
  async getGenerationDefaults(mode?: 'txt2img' | 'img2img' | 'txt2vid'): Promise<GenerationDefaults | Partial<GenerationDefaults>> {
    if (mode) {
      return this.request('GET', `/settings/generation/${mode}`)
    }
    return this.request('GET', '/settings/generation')
  }

  async updateGenerationDefaults(defaults: Partial<GenerationDefaults>): Promise<SettingsUpdateResponse<Partial<GenerationDefaults>>> {
    return this.request('PUT', '/settings/generation', defaults)
  }

  async updateGenerationDefaultsForMode(mode: 'txt2img' | 'img2img' | 'txt2vid', defaults: Partial<GenerationParams>): Promise<SettingsUpdateSingleModeResponse> {
    return this.request('PUT', `/settings/generation/${mode}`, defaults)
  }

  async getUIPreferences(): Promise<UIPreferences> {
    return this.request('GET', '/settings/preferences')
  }

  async updateUIPreferences(prefs: Partial<UIPreferences>): Promise<SettingsUpdateResponse<UIPreferences>> {
    return this.request('PUT', '/settings/preferences', prefs)
  }

  async resetSettings(): Promise<{ success: boolean; message: string }> {
    return this.request('POST', '/settings/reset')
  }

  // Integration secrets (HF, CivitAI tokens)
  async getIntegrations(): Promise<IntegrationsResponse> {
    return this.request('GET', '/settings/integrations')
  }

  async updateIntegrations(payload: IntegrationsUpdate): Promise<IntegrationsUpdateResponse> {
    return this.request('PUT', '/settings/integrations', payload)
  }
}

export interface IntegrationsResponse {
  hf_token_set: boolean
  hf_token_preview: string
  civitai_api_key_set: boolean
  civitai_api_key_preview: string
}

export interface IntegrationsUpdate {
  // Send `null` to explicitly clear a token; omit the field to leave it
  // unchanged; send a non-empty string to set a new token.
  hf_token?: string | null
  civitai_api_key?: string | null
}

export interface IntegrationsUpdateResponse {
  success: boolean
  hf_token_set: boolean
  civitai_api_key_set: boolean
}

// Preview Types
export interface PreviewSettings {
  enabled: boolean
  mode: 'none' | 'proj' | 'tae' | 'vae'
  interval: number
  max_size: number
  quality: number
}

export interface PreviewSettingsUpdateResponse {
  success: boolean
  settings: PreviewSettings
}

// Auto-unload (idle timeout) Types
export interface AutoUnloadPerKind {
  enabled: boolean
  timeout_minutes: number
}

export interface OutputSettingsResponse {
  output_group_folders: boolean
  output_path_template: string
  // Present only when the request included ?preview=<template>.
  preview?: string
}

export interface AutoUnloadSettings {
  main: AutoUnloadPerKind
  upscaler: AutoUnloadPerKind
  adetailer: AutoUnloadPerKind
}

export interface AutoUnloadKindStatus {
  is_loaded: boolean
  last_used_unix: number
}

export interface AutoUnloadStatus {
  settings: AutoUnloadSettings
  main: AutoUnloadKindStatus
  upscaler: AutoUnloadKindStatus
  adetailer: AutoUnloadKindStatus
}

// Assistant Types
export interface AssistantAction {
  type: 'set_setting' | 'load_model' | 'set_component' | 'unload_model' | 'refresh_models' | 'generate' | 'cancel_job' | 'navigate' | 'set_image' | 'apply_recommended_settings' | 'highlight_setting' | 'load_upscaler' | 'unload_upscaler' | 'upscale' | 'ask_user' | 'download_model' | 'get_job' | 'search_jobs' | 'load_job_model' | 'convert_model' | 'get_status' | 'get_models' | 'get_settings' | 'get_architectures' | 'list_jobs' | 'delete_jobs'
  parameters: Record<string, unknown>
}

export interface ToolCallInfo {
  name: string
  parameters: Record<string, unknown>
  result?: string
  executedOnBackend?: boolean
}

export interface AssistantMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: number
  actions?: AssistantAction[]
  thinking?: string           // Thinking/reasoning trace from LLM
  toolCalls?: ToolCallInfo[]  // All tool calls made during the request
  hidden?: boolean            // Internal messages that shouldn't be shown in UI
  isStreaming?: boolean       // True while message is being streamed
  generatedOutputs?: {        // Generated images/videos from jobs
    jobId: string
    type: string
    outputs: string[]         // Full URL paths like /output/...
  }
}

export interface AssistantContext {
  current_view: string
  settings: Record<string, unknown>
  model_info: {
    loaded: boolean
    name: string | null
    type: string | null
    architecture: string | null
    components: Record<string, string | null>
    architecture_info?: {
      name: string
      description: string
      requiredComponents: Record<string, string>
      optionalComponents: Record<string, string>
      generationDefaults: Record<string, unknown>
    }
  }
  upscaler_info?: {
    loaded: boolean
    name: string | null
  }
  available_models: {
    checkpoints: string[]
    diffusion_models: string[]
    vae: string[]
    loras: string[]
    clip: string[]
    t5: string[]
    controlnets: string[]
    esrgan: string[]
    llm: string[]
  }
  architecture_presets?: Record<string, {
    name: string
    description: string
    requiredComponents: Record<string, string>
    generationDefaults: Record<string, unknown>
  }>
  queue_stats: {
    pending: number
    processing: number
    completed: number
    failed: number
  }
  recommended_settings?: Record<string, unknown>
  recent_errors: string[]
  recent_jobs: Array<{
    type: string
    status: string
    error?: string
  }>
  last_action_results?: {
    successes: string[]
    errors: string[]
  }
}

export interface AssistantChatRequest {
  message: string
  context: AssistantContext
}

export interface AssistantChatResponse {
  success: boolean
  message?: string
  thinking?: string            // Thinking/reasoning trace from LLM
  actions?: AssistantAction[]
  tool_calls?: ToolCallInfo[]  // All tool calls made during the request
  error?: string
}

export interface AssistantStreamCallbacks {
  onContent?: (content: string) => void
  onThinking?: (thinking: string) => void
  onToolCall?: (toolCall: ToolCallInfo) => void
  onDone?: (response: AssistantChatResponse) => void
  onError?: (error: string, category?: string) => void
}

export interface AssistantHistoryResponse {
  messages: AssistantMessage[]
  count: number
}

export interface AssistantStatusResponse {
  enabled: boolean
  connected: boolean
  endpoint: string
  model: string
  available_models?: string[]
  proactive_suggestions: boolean
}

export interface AssistantSettings {
  enabled: boolean
  endpoint: string
  model: string
  temperature: number
  max_tokens: number
  timeout_seconds: number
  max_history_turns: number
  proactive_suggestions: boolean
  system_prompt: string
  default_system_prompt?: string
  has_api_key: boolean
}

export interface AssistantSettingsUpdateResponse {
  success: boolean
  settings: AssistantSettings
}

export interface ModelCapabilitiesResponse {
  model: string
  capabilities: string[]
  context_length: number
  family: string
  parameter_size: string
  has_vision: boolean
}

// Settings Types
export interface GenerationDefaults {
  txt2img: Partial<GenerationParams>
  img2img: Partial<GenerationParams>
  txt2vid: Partial<Txt2VidParams>
}

export interface LoraSettings {
  defaultWeight: number
  minWeight: number
  maxWeight: number
}

export interface LoraEntry {
  name: string
  weight: number
  isValid: boolean
}

export interface LoraListsPerMode {
  positive: LoraEntry[]
  negative: LoraEntry[]
}

export interface UIPreferences {
  desktop_notifications: boolean
  theme: string
  theme_custom: Record<string, string> | null
  /** Show inline "recommended" hints below each option in ModelLoad / Generate forms. Default true. */
  show_option_hints?: boolean
  lora_settings?: LoraSettings
  lora_lists?: {
    txt2img?: LoraListsPerMode
    img2img?: LoraListsPerMode
    txt2vid?: LoraListsPerMode
  }
}

export interface SettingsUpdateResponse<T> {
  success: boolean
  settings: T
}

export interface SettingsUpdateSingleModeResponse {
  success: boolean
  mode: string
  preferences: Partial<GenerationParams>
}

// Download Types
export interface DownloadParams {
  source?: 'url' | 'civitai' | 'huggingface'
  model_type: 'checkpoint' | 'vae' | 'lora' | 'clip' | 't5' | 'embedding' | 'controlnet' | 'ip_adapter' | 'llm' | 'esrgan' | 'diffusion' | 'taesd' | 'motion_module' | 'adetailer'
  subfolder?: string
  url?: string
  model_id?: string  // For CivitAI
  repo_id?: string   // For HuggingFace
  filename?: string  // For HuggingFace or custom filename
  revision?: string  // For HuggingFace
  // Whole-repo HF directory download (SenseNova U1.5 etc). When present the
  // entire repo tree lands under <target_type_dir>/<repo-basename>/ and
  // filename is ignored. Optional glob filters override the default excludes
  // (*.md, *.png, README, .gitattributes).
  bundle?: 'directory'
  include_patterns?: string[]
  exclude_patterns?: string[]
}

export interface DownloadResponse {
  success: boolean
  download_job_id: string
  hash_job_id: string
  source: string
  model_type: string
  position: number
}

export interface CivitAIModelInfo {
  success: boolean
  model_id: number
  version_id: number
  name: string
  version_name: string
  type: string
  base_model: string
  filename: string
  file_size: number
  sha256: string
  download_url: string
}

export interface HuggingFaceModelInfo {
  success: boolean
  repo_id: string
  filename: string
  revision: string
  file_size: number
  download_url: string
}

export interface ModelPathsConfig {
  checkpoints: string
  diffusion_models: string
  vae: string
  lora: string
  clip: string
  t5: string
  embeddings: string
  controlnet: string
  llm: string
  esrgan: string
  taesd: string
}

export interface UploadModelResponse {
  success: boolean
  filename: string
  model_type: string
  size_bytes: number
  full_path: string
  subfolder?: string
}

// Architecture Types
/**
 * Per-component scoring rule. The WebUI's component dropdowns apply these
 * regex/score bonuses on top of the legacy hardcoded ranking so adding a
 * new architecture is a JSON-only change. Multiple rules can fire on the
 * same file — their bonuses accumulate.
 */
export interface ComponentScoringRule {
  regex: string
  score: number
}

/**
 * Architecture-matching rule. The backend reports a single sd.cpp version
 * string per loaded model (e.g. "SeFi-Image"), but a single architecture
 * can split into multiple WebUI presets (Turbo / Base / RL) with different
 * defaults. `match.architecture` is the reported string this preset claims
 * to handle; `match.nameRegex` (optional) is tested against the loaded
 * model's filename for disambiguation. Presets without nameRegex are the
 * fallback for their architecture.
 */
export interface ArchitectureMatchRule {
  architecture?: string
  nameRegex?: string
}

/**
 * One downloadable file (or HF-directory bundle) belonging to an architecture.
 * The `component` field matches a key in requiredComponents/optionalComponents
 * so the UI can group cards by component. `target_type` is the model_type the
 * download manager writes into. For `bundle: "directory"` the entire HF repo
 * tree lands under <target_type_dir>/<repo-basename>/ and `filename` is
 * ignored.
 */
export interface ArchitectureDownload {
  id: string
  label: string
  component: string
  target_type: 'checkpoint' | 'diffusion' | 'vae' | 'lora' | 'clip' | 't5' | 'embedding' | 'controlnet' | 'llm' | 'esrgan' | 'taesd' | 'motion_module' | 'adetailer' | 'ip_adapter'
  source: 'url' | 'civitai' | 'huggingface'
  url?: string
  model_id?: string
  repo_id?: string
  filename?: string
  revision?: string
  // Optional subdirectory beneath <target_type_dir>. Used to disambiguate
  // files that ship with generic names (diffusion_pytorch_model.safetensors,
  // model.safetensors) so two different architectures don't stomp each other.
  // If unset, the file lands directly under the model-type root and the
  // basename must be unique enough on its own.
  subfolder?: string
  bundle?: 'directory'
  include_patterns?: string[]
  exclude_patterns?: string[]
  size_bytes?: number
  recommended?: boolean
  notes?: string
}

export interface ArchitecturePreset {
  id: string
  name: string
  description: string
  aliases: string[]
  requiredComponents: Record<string, string>
  optionalComponents: Record<string, string>
  loadOptions: Record<string, unknown>
  imageEditMode?: 'ref_images' | 'init_image' | 'none'
  videoModel?: boolean
  generationDefaults: Record<string, unknown>
  match?: ArchitectureMatchRule
  componentScoring?: Partial<Record<'vae' | 'clip' | 't5' | 'llm' | 'controlnet' | 'taesd' | 'embeddings_connectors', ComponentScoringRule[]>>
  // Files image editing needs on top of text-to-image. The Generate page warns on the
  // Image Edit tab when the loaded component's file name does not match nameRegex.
  imageEditNeeds?: ImageEditNeed[]
  downloads?: ArchitectureDownload[]
}

export interface ImageEditNeed {
  component: string      // loaded component slot, e.g. 'embeddings_connectors'
  nameRegex: string      // the loaded file name must match this (case-insensitive)
  message: string
}

export interface ArchitecturesResponse {
  architectures: Record<string, ArchitecturePreset>
  current_architecture: string | null
  current_preset: ArchitecturePreset | null
}

export interface ArchitectureDetectResponse {
  detected: boolean
  architecture: ArchitecturePreset | null
}

// Option Descriptions Types
export interface OptionDescription {
  label: string
  description: string
  type: 'boolean' | 'number' | 'select' | 'string'
  default?: unknown
  values?: Record<string, string>
  recommended?: string
}

export interface OptionDescriptionsResponse {
  options: Record<string, OptionDescription>
  categories?: Record<string, {
    label: string
    options: string[]
  }>
}

export const api = new ApiClient()
