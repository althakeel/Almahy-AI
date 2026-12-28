import{createRequire}from'node:module';const require=createRequire(import.meta.url);
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
  get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
}) : x)(function(x) {
  if (typeof require !== "undefined") return require.apply(this, arguments);
  throw Error('Dynamic require of "' + x + '" is not supported');
});
var __commonJS = (cb, mod) => function __require2() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// node_modules/ws/lib/constants.js
var require_constants = __commonJS({
  "node_modules/ws/lib/constants.js"(exports, module) {
    "use strict";
    var BINARY_TYPES = ["nodebuffer", "arraybuffer", "fragments"];
    var hasBlob = typeof Blob !== "undefined";
    if (hasBlob) BINARY_TYPES.push("blob");
    module.exports = {
      BINARY_TYPES,
      CLOSE_TIMEOUT: 3e4,
      EMPTY_BUFFER: Buffer.alloc(0),
      GUID: "258EAFA5-E914-47DA-95CA-C5AB0DC85B11",
      hasBlob,
      kForOnEventAttribute: Symbol("kIsForOnEventAttribute"),
      kListener: Symbol("kListener"),
      kStatusCode: Symbol("status-code"),
      kWebSocket: Symbol("websocket"),
      NOOP: () => {
      }
    };
  }
});

// node_modules/ws/lib/buffer-util.js
var require_buffer_util = __commonJS({
  "node_modules/ws/lib/buffer-util.js"(exports, module) {
    "use strict";
    var { websocketMask, websocketUnmask } = __require("http");
    var {
      types: { isAnyArrayBuffer }
    } = __require("util");
    var { EMPTY_BUFFER } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    function concat(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) return list[0];
      const target = Buffer.allocUnsafe(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function concatSlow(list, totalLength) {
      if (list.length === 0) return EMPTY_BUFFER;
      if (list.length === 1) {
        const buf = list[0];
        if (buf.length === buf.buffer.byteLength) return buf;
        const target2 = Buffer.allocUnsafeSlow(buf.length);
        target2.set(buf);
        return target2;
      }
      const target = Buffer.allocUnsafeSlow(totalLength);
      let offset = 0;
      for (let i = 0; i < list.length; i++) {
        const buf = list[i];
        target.set(buf, offset);
        offset += buf.length;
      }
      if (offset < totalLength) {
        return new FastBuffer(target.buffer, target.byteOffset, offset);
      }
      return target;
    }
    function _mask(source, mask, output, offset, length) {
      for (let i = 0; i < length; i++) {
        output[offset + i] = source[i] ^ mask[i & 3];
      }
    }
    function _unmask(buffer, mask) {
      for (let i = 0; i < buffer.length; i++) {
        buffer[i] ^= mask[i & 3];
      }
    }
    function toArrayBuffer(buf) {
      if (buf.length === buf.buffer.byteLength) {
        return buf.buffer;
      }
      return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length);
    }
    function toBuffer(data) {
      toBuffer.readOnly = true;
      if (Buffer.isBuffer(data)) return data;
      let buf;
      if (isAnyArrayBuffer(data)) {
        buf = new FastBuffer(data);
      } else if (ArrayBuffer.isView(data)) {
        buf = new FastBuffer(data.buffer, data.byteOffset, data.byteLength);
      } else {
        buf = Buffer.from(data);
        toBuffer.readOnly = false;
      }
      return buf;
    }
    module.exports = {
      concat,
      concatSlow,
      mask: _mask,
      toArrayBuffer,
      toBuffer,
      unmask: _unmask
    };
    if (websocketMask) {
      module.exports.mask = function(source, mask, output, offset, length) {
        if (length < 24) _mask(source, mask, output, offset, length);
        else websocketMask(source, mask, output, offset, length);
      };
      module.exports.unmask = function(buffer, mask) {
        if (buffer.length < 24) _unmask(buffer, mask);
        else websocketUnmask(buffer, mask);
      };
    } else if (!process.env.WS_NO_BUFFER_UTIL) {
      try {
        const bufferUtil = __require("bufferutil");
        module.exports.mask = function(source, mask, output, offset, length) {
          if (length < 48) _mask(source, mask, output, offset, length);
          else bufferUtil.mask(source, mask, output, offset, length);
        };
        module.exports.unmask = function(buffer, mask) {
          if (buffer.length < 32) _unmask(buffer, mask);
          else bufferUtil.unmask(buffer, mask);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/limiter.js
var require_limiter = __commonJS({
  "node_modules/ws/lib/limiter.js"(exports, module) {
    "use strict";
    var kDone = Symbol("kDone");
    var kRun = Symbol("kRun");
    var Limiter = class {
      /**
       * Creates a new `Limiter`.
       *
       * @param {Number} [concurrency=Infinity] The maximum number of jobs allowed
       *     to run concurrently
       */
      constructor(concurrency) {
        this[kDone] = () => {
          this.pending--;
          this[kRun]();
        };
        this.concurrency = concurrency || Infinity;
        this.jobs = [];
        this.pending = 0;
      }
      /**
       * Adds a job to the queue.
       *
       * @param {Function} job The job to run
       * @public
       */
      add(job) {
        this.jobs.push(job);
        this[kRun]();
      }
      /**
       * Removes a job from the queue and runs it if possible.
       *
       * @private
       */
      [kRun]() {
        if (this.pending === this.concurrency) return;
        if (this.jobs.length) {
          const job = this.jobs.shift();
          this.pending++;
          job(this[kDone]);
        }
      }
    };
    module.exports = Limiter;
  }
});

// node_modules/ws/lib/permessage-deflate.js
var require_permessage_deflate = __commonJS({
  "node_modules/ws/lib/permessage-deflate.js"(exports, module) {
    "use strict";
    var zlib = __require("zlib");
    var bufferUtil = require_buffer_util();
    var Limiter = require_limiter();
    var { kStatusCode, NOOP } = require_constants();
    var FastBuffer = Buffer[Symbol.species];
    var TRAILER = Buffer.from([0, 0, 255, 255]);
    var kPerMessageDeflate = Symbol("permessage-deflate");
    var kTotalLength = Symbol("total-length");
    var kCallback = Symbol("callback");
    var kBuffers = Symbol("buffers");
    var windowBitsRegex = /^(?:[89]|1[0-5])$/;
    var zlibLimiter;
    var PerMessageDeflate2 = class {
      /**
       * Creates a PerMessageDeflate instance.
       *
       * @param {Object} [options] Configuration options
       * @param {(Boolean|Number)} [options.clientMaxWindowBits] Advertise support
       *     for, or request, a custom client window size
       * @param {Boolean} [options.clientNoContextTakeover=false] Advertise/
       *     acknowledge disabling of client context takeover
       * @param {Number} [options.concurrencyLimit=10] The number of concurrent
       *     calls to zlib
       * @param {Boolean} [options.isServer=false] Create the instance in either
       *     server or client mode
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {(Boolean|Number)} [options.serverMaxWindowBits] Request/confirm the
       *     use of a custom server window size
       * @param {Boolean} [options.serverNoContextTakeover=false] Request/accept
       *     disabling of server context takeover
       * @param {Number} [options.threshold=1024] Size (in bytes) below which
       *     messages should not be compressed if context takeover is disabled
       * @param {Object} [options.zlibDeflateOptions] Options to pass to zlib on
       *     deflate
       * @param {Object} [options.zlibInflateOptions] Options to pass to zlib on
       *     inflate
       */
      constructor(options) {
        this._options = options || {};
        this._threshold = this._options.threshold !== void 0 ? this._options.threshold : 1024;
        this._maxPayload = this._options.maxPayload | 0;
        this._isServer = !!this._options.isServer;
        this._deflate = null;
        this._inflate = null;
        this.params = null;
        if (!zlibLimiter) {
          const concurrency = this._options.concurrencyLimit !== void 0 ? this._options.concurrencyLimit : 10;
          zlibLimiter = new Limiter(concurrency);
        }
      }
      /**
       * @type {String}
       */
      static get extensionName() {
        return "permessage-deflate";
      }
      /**
       * Create an extension negotiation offer.
       *
       * @return {Object} Extension parameters
       * @public
       */
      offer() {
        const params = {};
        if (this._options.serverNoContextTakeover) {
          params.server_no_context_takeover = true;
        }
        if (this._options.clientNoContextTakeover) {
          params.client_no_context_takeover = true;
        }
        if (this._options.serverMaxWindowBits) {
          params.server_max_window_bits = this._options.serverMaxWindowBits;
        }
        if (this._options.clientMaxWindowBits) {
          params.client_max_window_bits = this._options.clientMaxWindowBits;
        } else if (this._options.clientMaxWindowBits == null) {
          params.client_max_window_bits = true;
        }
        return params;
      }
      /**
       * Accept an extension negotiation offer/response.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Object} Accepted configuration
       * @public
       */
      accept(configurations) {
        configurations = this.normalizeParams(configurations);
        this.params = this._isServer ? this.acceptAsServer(configurations) : this.acceptAsClient(configurations);
        return this.params;
      }
      /**
       * Releases all resources used by the extension.
       *
       * @public
       */
      cleanup() {
        if (this._inflate) {
          this._inflate.close();
          this._inflate = null;
        }
        if (this._deflate) {
          const callback = this._deflate[kCallback];
          this._deflate.close();
          this._deflate = null;
          if (callback) {
            callback(
              new Error(
                "The deflate stream was closed while data was being processed"
              )
            );
          }
        }
      }
      /**
       *  Accept an extension negotiation offer.
       *
       * @param {Array} offers The extension negotiation offers
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsServer(offers) {
        const opts = this._options;
        const accepted = offers.find((params) => {
          if (opts.serverNoContextTakeover === false && params.server_no_context_takeover || params.server_max_window_bits && (opts.serverMaxWindowBits === false || typeof opts.serverMaxWindowBits === "number" && opts.serverMaxWindowBits > params.server_max_window_bits) || typeof opts.clientMaxWindowBits === "number" && (typeof params.client_max_window_bits === "number" ? opts.clientMaxWindowBits > params.client_max_window_bits : !params.client_max_window_bits)) {
            return false;
          }
          return true;
        });
        if (!accepted) {
          throw new Error("None of the extension offers can be accepted");
        }
        if (opts.serverNoContextTakeover) {
          accepted.server_no_context_takeover = true;
        }
        if (opts.clientNoContextTakeover) {
          accepted.client_no_context_takeover = true;
        }
        if (typeof opts.serverMaxWindowBits === "number") {
          accepted.server_max_window_bits = opts.serverMaxWindowBits;
        }
        if (typeof opts.clientMaxWindowBits === "number") {
          accepted.client_max_window_bits = opts.clientMaxWindowBits;
        } else if (accepted.client_max_window_bits === true || opts.clientMaxWindowBits === false) {
          delete accepted.client_max_window_bits;
        }
        return accepted;
      }
      /**
       * Accept the extension negotiation response.
       *
       * @param {Array} response The extension negotiation response
       * @return {Object} Accepted configuration
       * @private
       */
      acceptAsClient(response) {
        if (response.length > 1) {
          throw new Error("Multiple extension negotiation responses");
        }
        const params = response[0];
        if (!params.client_no_context_takeover) {
          if (this._options.clientNoContextTakeover) {
            params.client_no_context_takeover = true;
          }
        } else if (this._options.clientNoContextTakeover === false) {
          throw new Error('Unexpected parameter "client_no_context_takeover"');
        }
        if (this._options.serverNoContextTakeover && !params.server_no_context_takeover) {
          throw new Error('Missing parameter "server_no_context_takeover"');
        }
        if (!params.client_max_window_bits) {
          if (typeof this._options.clientMaxWindowBits === "number") {
            params.client_max_window_bits = this._options.clientMaxWindowBits;
          }
        } else if (this._options.clientMaxWindowBits === false || typeof this._options.clientMaxWindowBits === "number" && params.client_max_window_bits > this._options.clientMaxWindowBits) {
          throw new Error(
            'Unexpected or invalid parameter "client_max_window_bits"'
          );
        }
        if (typeof this._options.serverMaxWindowBits === "number" && (!params.server_max_window_bits || params.server_max_window_bits > this._options.serverMaxWindowBits)) {
          throw new Error('Missing or invalid parameter "server_max_window_bits"');
        }
        return params;
      }
      /**
       * Normalize parameters.
       *
       * @param {Array} configurations The extension negotiation offers/response
       * @return {Array} The offers/response with normalized parameters
       * @private
       */
      normalizeParams(configurations) {
        configurations.forEach((params) => {
          Object.keys(params).forEach((key) => {
            let value = params[key];
            if (value.length > 1) {
              throw new Error(`Parameter "${key}" must have only a single value`);
            }
            value = value[0];
            if (key === "client_max_window_bits") {
              if (value !== true) {
                if (!windowBitsRegex.test(value)) {
                  throw new TypeError(
                    `Invalid value for parameter "${key}": ${value}`
                  );
                }
                value = +value;
              } else if (!this._isServer) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else if (key === "server_max_window_bits") {
              if (!windowBitsRegex.test(value)) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
              value = +value;
            } else if (key === "client_no_context_takeover" || key === "server_no_context_takeover") {
              if (value !== true) {
                throw new TypeError(
                  `Invalid value for parameter "${key}": ${value}`
                );
              }
            } else {
              throw new Error(`Unknown parameter "${key}"`);
            }
            params[key] = value;
          });
        });
        return configurations;
      }
      /**
       * Decompress data. Concurrency limited.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      decompress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._decompress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Compress data. Concurrency limited.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @public
       */
      compress(data, fin, callback) {
        zlibLimiter.add((done) => {
          this._compress(data, fin, (err, result) => {
            done();
            callback(err, result);
          });
        });
      }
      /**
       * Decompress data.
       *
       * @param {Buffer} data Compressed data
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _decompress(data, fin, callback) {
        const endpoint = this._isServer ? "client" : "server";
        if (!this._inflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._inflate = zlib.createInflateRaw({
            ...this._options.zlibInflateOptions,
            windowBits
          });
          this._inflate[kPerMessageDeflate] = this;
          this._inflate[kTotalLength] = 0;
          this._inflate[kBuffers] = [];
          this._inflate.on("error", inflateOnError);
          this._inflate.on("data", inflateOnData);
        }
        this._inflate[kCallback] = callback;
        this._inflate.write(data);
        if (fin) this._inflate.write(TRAILER);
        this._inflate.flush(() => {
          if (!this._inflate) {
            return;
          }
          const concat = fin ? bufferUtil.concat : bufferUtil.concatSlow;
          const data2 = concat(this._inflate[kBuffers], this._inflate[kTotalLength]);
          if (this._inflate._readableState.endEmitted) {
            this._inflate.close();
            this._inflate = null;
          } else {
            this._inflate[kTotalLength] = 0;
            this._inflate[kBuffers] = [];
            if (fin && this.params[`${endpoint}_no_context_takeover`]) {
              this._inflate.reset();
            }
          }
          callback(null, data2);
        });
      }
      /**
       * Compress data.
       *
       * @param {(Buffer|String)} data Data to compress
       * @param {Boolean} fin Specifies whether or not this is the last fragment
       * @param {Function} callback Callback
       * @private
       */
      _compress(data, fin, callback) {
        const endpoint = this._isServer ? "server" : "client";
        if (!this._deflate) {
          const key = `${endpoint}_max_window_bits`;
          const windowBits = typeof this.params[key] !== "number" ? zlib.Z_DEFAULT_WINDOWBITS : this.params[key];
          this._deflate = zlib.createDeflateRaw({
            ...this._options.zlibDeflateOptions,
            windowBits
          });
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          this._deflate.on("data", deflateOnData);
        }
        this._deflate[kCallback] = callback;
        this._deflate.write(data);
        this._deflate.flush(zlib.Z_SYNC_FLUSH, () => {
          if (!this._deflate) {
            return;
          }
          let data2 = bufferUtil.concat(
            this._deflate[kBuffers],
            this._deflate[kTotalLength]
          );
          if (fin) {
            data2 = new FastBuffer(data2.buffer, data2.byteOffset, data2.length - 4);
          }
          this._deflate[kCallback] = null;
          this._deflate[kTotalLength] = 0;
          this._deflate[kBuffers] = [];
          if (fin && this.params[`${endpoint}_no_context_takeover`]) {
            this._deflate.reset();
          }
          callback(null, data2);
        });
      }
    };
    module.exports = PerMessageDeflate2;
    function deflateOnData(chunk) {
      this[kBuffers].push(chunk);
      this[kTotalLength] += chunk.length;
    }
    function inflateOnData(chunk) {
      this[kTotalLength] += chunk.length;
      if (this[kPerMessageDeflate]._maxPayload < 1 || this[kTotalLength] <= this[kPerMessageDeflate]._maxPayload) {
        this[kBuffers].push(chunk);
        return;
      }
      this.removeListener("data", inflateOnData);
      this.removeListener("error", inflateOnError);
      this.on("error", NOOP);
      this.close();
      this[kPerMessageDeflate]._inflate = null;
      const err = new RangeError("Max payload size exceeded");
      err.code = "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH";
      err[kStatusCode] = 1009;
      this[kCallback](err);
    }
    function inflateOnError(err) {
      this[kPerMessageDeflate]._inflate = null;
      err[kStatusCode] = 1007;
      this[kCallback](err);
    }
  }
});

// node_modules/ws/lib/validation.js
var require_validation = __commonJS({
  "node_modules/ws/lib/validation.js"(exports, module) {
    "use strict";
    var { isUtf8 } = __require("buffer");
    var { hasBlob } = require_constants();
    var tokenChars = [
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 0 - 15
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      0,
      // 16 - 31
      0,
      1,
      0,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      1,
      1,
      0,
      1,
      1,
      0,
      // 32 - 47
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      0,
      0,
      0,
      // 48 - 63
      0,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 64 - 79
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      0,
      0,
      1,
      1,
      // 80 - 95
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      // 96 - 111
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      1,
      0,
      1,
      0,
      1,
      0
      // 112 - 127
    ];
    function isValidStatusCode(code) {
      return code >= 1e3 && code <= 1014 && code !== 1004 && code !== 1005 && code !== 1006 || code >= 3e3 && code <= 4999;
    }
    function _isValidUTF8(buf) {
      const len = buf.length;
      let i = 0;
      while (i < len) {
        if ((buf[i] & 128) === 0) {
          i++;
        } else if ((buf[i] & 224) === 192) {
          if (i + 1 === len || (buf[i + 1] & 192) !== 128 || (buf[i] & 254) === 192) {
            return false;
          }
          i += 2;
        } else if ((buf[i] & 240) === 224) {
          if (i + 2 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || buf[i] === 224 && (buf[i + 1] & 224) === 128 || // Overlong
          buf[i] === 237 && (buf[i + 1] & 224) === 160) {
            return false;
          }
          i += 3;
        } else if ((buf[i] & 248) === 240) {
          if (i + 3 >= len || (buf[i + 1] & 192) !== 128 || (buf[i + 2] & 192) !== 128 || (buf[i + 3] & 192) !== 128 || buf[i] === 240 && (buf[i + 1] & 240) === 128 || // Overlong
          buf[i] === 244 && buf[i + 1] > 143 || buf[i] > 244) {
            return false;
          }
          i += 4;
        } else {
          return false;
        }
      }
      return true;
    }
    function isBlob(value) {
      return hasBlob && typeof value === "object" && typeof value.arrayBuffer === "function" && typeof value.type === "string" && typeof value.stream === "function" && (value[Symbol.toStringTag] === "Blob" || value[Symbol.toStringTag] === "File");
    }
    module.exports = {
      isBlob,
      isValidStatusCode,
      isValidUTF8: _isValidUTF8,
      tokenChars
    };
    if (isUtf8) {
      module.exports.isValidUTF8 = function(buf) {
        return buf.length < 24 ? _isValidUTF8(buf) : isUtf8(buf);
      };
    } else if (!process.env.WS_NO_UTF_8_VALIDATE) {
      try {
        const isValidUTF8 = __require("utf-8-validate");
        module.exports.isValidUTF8 = function(buf) {
          return buf.length < 32 ? _isValidUTF8(buf) : isValidUTF8(buf);
        };
      } catch (e) {
      }
    }
  }
});

// node_modules/ws/lib/receiver.js
var require_receiver = __commonJS({
  "node_modules/ws/lib/receiver.js"(exports, module) {
    "use strict";
    var { Writable } = __require("stream");
    var PerMessageDeflate2 = require_permessage_deflate();
    var {
      BINARY_TYPES,
      EMPTY_BUFFER,
      kStatusCode,
      kWebSocket
    } = require_constants();
    var { concat, toArrayBuffer, unmask } = require_buffer_util();
    var { isValidStatusCode, isValidUTF8 } = require_validation();
    var FastBuffer = Buffer[Symbol.species];
    var GET_INFO = 0;
    var GET_PAYLOAD_LENGTH_16 = 1;
    var GET_PAYLOAD_LENGTH_64 = 2;
    var GET_MASK = 3;
    var GET_DATA = 4;
    var INFLATING = 5;
    var DEFER_EVENT = 6;
    var Receiver2 = class extends Writable {
      /**
       * Creates a Receiver instance.
       *
       * @param {Object} [options] Options object
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {String} [options.binaryType=nodebuffer] The type for binary data
       * @param {Object} [options.extensions] An object containing the negotiated
       *     extensions
       * @param {Boolean} [options.isServer=false] Specifies whether to operate in
       *     client or server mode
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message length
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       */
      constructor(options = {}) {
        super();
        this._allowSynchronousEvents = options.allowSynchronousEvents !== void 0 ? options.allowSynchronousEvents : true;
        this._binaryType = options.binaryType || BINARY_TYPES[0];
        this._extensions = options.extensions || {};
        this._isServer = !!options.isServer;
        this._maxBufferedChunks = options.maxBufferedChunks | 0;
        this._maxFragments = options.maxFragments | 0;
        this._maxPayload = options.maxPayload | 0;
        this._skipUTF8Validation = !!options.skipUTF8Validation;
        this[kWebSocket] = void 0;
        this._bufferedBytes = 0;
        this._buffers = [];
        this._headIndex = 0;
        this._compressed = false;
        this._payloadLength = 0;
        this._mask = void 0;
        this._fragmented = 0;
        this._masked = false;
        this._fin = false;
        this._opcode = 0;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._numFragments = 0;
        this._fragments = [];
        this._errored = false;
        this._loop = false;
        this._state = GET_INFO;
      }
      /**
       * Implements `Writable.prototype._write()`.
       *
       * @param {Buffer} chunk The chunk of data to write
       * @param {String} encoding The character encoding of `chunk`
       * @param {Function} cb Callback
       * @private
       */
      _write(chunk, encoding, cb) {
        if (this._errored || this._opcode === 8 && this._state === GET_INFO) {
          cb();
          return;
        }
        if (this._maxBufferedChunks > 0 && this._buffers.length >= this._maxBufferedChunks) {
          cb(
            this.createError(
              RangeError,
              "Too many buffered chunks",
              false,
              1008,
              "WS_ERR_TOO_MANY_BUFFERED_PARTS"
            )
          );
          return;
        }
        this._bufferedBytes += chunk.length;
        this._buffers.push(chunk);
        this.startLoop(cb);
      }
      /**
       * Consumes `n` bytes from the buffered data.
       *
       * @param {Number} n The number of bytes to consume
       * @return {Buffer} The consumed bytes
       * @private
       */
      consume(n) {
        this._bufferedBytes -= n;
        const head = this._buffers[this._headIndex];
        if (n === head.length) {
          this._headIndex++;
          if (!this._fin && !this._compressed && this._state === GET_DATA && head.length !== head.buffer.byteLength) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(head);
            return dst2;
          }
          return head;
        }
        if (n < head.length) {
          this._buffers[this._headIndex] = new FastBuffer(
            head.buffer,
            head.byteOffset + n,
            head.length - n
          );
          if (!this._fin && !this._compressed && this._state === GET_DATA) {
            const dst2 = Buffer.allocUnsafeSlow(n);
            dst2.set(new Uint8Array(head.buffer, head.byteOffset, n));
            return dst2;
          }
          return new FastBuffer(head.buffer, head.byteOffset, n);
        }
        let dst;
        if (!this._fin && !this._compressed && this._state === GET_DATA) {
          dst = Buffer.allocUnsafeSlow(n);
        } else {
          dst = Buffer.allocUnsafe(n);
        }
        do {
          const buf = this._buffers[this._headIndex];
          const offset = dst.length - n;
          if (n >= buf.length) {
            dst.set(buf, offset);
            this._headIndex++;
          } else {
            dst.set(new Uint8Array(buf.buffer, buf.byteOffset, n), offset);
            this._buffers[this._headIndex] = new FastBuffer(
              buf.buffer,
              buf.byteOffset + n,
              buf.length - n
            );
          }
          n -= buf.length;
        } while (n > 0);
        return dst;
      }
      /**
       * Flushes already consumed buffers.
       *
       * @private
       */
      flushConsumedBuffers() {
        if (this._headIndex === 0) return;
        this._buffers.splice(0, this._headIndex);
        this._headIndex = 0;
      }
      /**
       * Starts the parsing loop.
       *
       * @param {Function} cb Callback
       * @private
       */
      startLoop(cb) {
        this._loop = true;
        do {
          switch (this._state) {
            case GET_INFO:
              this.getInfo(cb);
              break;
            case GET_PAYLOAD_LENGTH_16:
              this.getPayloadLength16(cb);
              break;
            case GET_PAYLOAD_LENGTH_64:
              this.getPayloadLength64(cb);
              break;
            case GET_MASK:
              this.getMask();
              break;
            case GET_DATA:
              this.getData(cb);
              break;
            case INFLATING:
            case DEFER_EVENT:
              this.flushConsumedBuffers();
              this._loop = false;
              return;
          }
        } while (this._loop);
        this.flushConsumedBuffers();
        if (!this._errored) cb();
      }
      /**
       * Reads the first two bytes of a frame.
       *
       * @param {Function} cb Callback
       * @private
       */
      getInfo(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        let buf = this._buffers[this._headIndex];
        if (buf.length > 2) {
          this._bufferedBytes -= 2;
          this._buffers[this._headIndex] = new FastBuffer(
            buf.buffer,
            buf.byteOffset + 2,
            buf.length - 2
          );
        } else {
          buf = this.consume(2);
        }
        if ((buf[0] & 48) !== 0) {
          const error = this.createError(
            RangeError,
            "RSV2 and RSV3 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_2_3"
          );
          cb(error);
          return;
        }
        const compressed = (buf[0] & 64) === 64;
        if (compressed && !this._extensions[PerMessageDeflate2.extensionName]) {
          const error = this.createError(
            RangeError,
            "RSV1 must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_RSV_1"
          );
          cb(error);
          return;
        }
        this._fin = (buf[0] & 128) === 128;
        this._opcode = buf[0] & 15;
        this._payloadLength = buf[1] & 127;
        if (this._opcode === 0) {
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (!this._fragmented) {
            const error = this.createError(
              RangeError,
              "invalid opcode 0",
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._opcode = this._fragmented;
        } else if (this._opcode === 1 || this._opcode === 2) {
          if (this._fragmented) {
            const error = this.createError(
              RangeError,
              `invalid opcode ${this._opcode}`,
              true,
              1002,
              "WS_ERR_INVALID_OPCODE"
            );
            cb(error);
            return;
          }
          this._compressed = compressed;
        } else if (this._opcode > 7 && this._opcode < 11) {
          if (!this._fin) {
            const error = this.createError(
              RangeError,
              "FIN must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_FIN"
            );
            cb(error);
            return;
          }
          if (compressed) {
            const error = this.createError(
              RangeError,
              "RSV1 must be clear",
              true,
              1002,
              "WS_ERR_UNEXPECTED_RSV_1"
            );
            cb(error);
            return;
          }
          if (this._payloadLength > 125 || this._opcode === 8 && this._payloadLength === 1) {
            const error = this.createError(
              RangeError,
              `invalid payload length ${this._payloadLength}`,
              true,
              1002,
              "WS_ERR_INVALID_CONTROL_PAYLOAD_LENGTH"
            );
            cb(error);
            return;
          }
        } else {
          const error = this.createError(
            RangeError,
            `invalid opcode ${this._opcode}`,
            true,
            1002,
            "WS_ERR_INVALID_OPCODE"
          );
          cb(error);
          return;
        }
        if (!this._fin && !this._fragmented) this._fragmented = this._opcode;
        this._masked = (buf[1] & 128) === 128;
        if (this._isServer) {
          if (!this._masked) {
            const error = this.createError(
              RangeError,
              "MASK must be set",
              true,
              1002,
              "WS_ERR_EXPECTED_MASK"
            );
            cb(error);
            return;
          }
        } else if (this._masked) {
          const error = this.createError(
            RangeError,
            "MASK must be clear",
            true,
            1002,
            "WS_ERR_UNEXPECTED_MASK"
          );
          cb(error);
          return;
        }
        if (this._payloadLength === 126) this._state = GET_PAYLOAD_LENGTH_16;
        else if (this._payloadLength === 127) this._state = GET_PAYLOAD_LENGTH_64;
        else this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+16).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength16(cb) {
        if (this._bufferedBytes < 2) {
          this._loop = false;
          return;
        }
        this._payloadLength = this.consume(2).readUInt16BE(0);
        this.haveLength(cb);
      }
      /**
       * Gets extended payload length (7+64).
       *
       * @param {Function} cb Callback
       * @private
       */
      getPayloadLength64(cb) {
        if (this._bufferedBytes < 8) {
          this._loop = false;
          return;
        }
        const buf = this.consume(8);
        const num = buf.readUInt32BE(0);
        if (num > Math.pow(2, 53 - 32) - 1) {
          const error = this.createError(
            RangeError,
            "Unsupported WebSocket frame: payload length > 2^53 - 1",
            false,
            1009,
            "WS_ERR_UNSUPPORTED_DATA_PAYLOAD_LENGTH"
          );
          cb(error);
          return;
        }
        this._payloadLength = num * Math.pow(2, 32) + buf.readUInt32BE(4);
        this.haveLength(cb);
      }
      /**
       * Payload length has been read.
       *
       * @param {Function} cb Callback
       * @private
       */
      haveLength(cb) {
        if (this._payloadLength && this._opcode < 8) {
          this._totalPayloadLength += this._payloadLength;
          if (this._totalPayloadLength > this._maxPayload && this._maxPayload > 0) {
            const error = this.createError(
              RangeError,
              "Max payload size exceeded",
              false,
              1009,
              "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
            );
            cb(error);
            return;
          }
        }
        if (this._masked) this._state = GET_MASK;
        else this._state = GET_DATA;
      }
      /**
       * Reads mask bytes.
       *
       * @private
       */
      getMask() {
        if (this._bufferedBytes < 4) {
          this._loop = false;
          return;
        }
        this._mask = this.consume(4);
        this._state = GET_DATA;
      }
      /**
       * Reads data bytes.
       *
       * @param {Function} cb Callback
       * @private
       */
      getData(cb) {
        let data = EMPTY_BUFFER;
        if (this._payloadLength) {
          if (this._bufferedBytes < this._payloadLength) {
            this._loop = false;
            return;
          }
          data = this.consume(this._payloadLength);
          if (this._masked && (this._mask[0] | this._mask[1] | this._mask[2] | this._mask[3]) !== 0) {
            unmask(data, this._mask);
          }
        }
        this._mask = void 0;
        if (this._opcode > 7) {
          this.controlMessage(data, cb);
          return;
        }
        if (this._maxFragments > 0 && ++this._numFragments > this._maxFragments) {
          const error = this.createError(
            RangeError,
            "Too many message fragments",
            false,
            1008,
            "WS_ERR_TOO_MANY_BUFFERED_PARTS"
          );
          cb(error);
          return;
        }
        if (this._compressed) {
          this._state = INFLATING;
          this.decompress(data, cb);
          return;
        }
        if (data.length) {
          this._messageLength = this._totalPayloadLength;
          this._fragments.push(data);
        }
        this.dataMessage(cb);
      }
      /**
       * Decompresses data.
       *
       * @param {Buffer} data Compressed data
       * @param {Function} cb Callback
       * @private
       */
      decompress(data, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        perMessageDeflate.decompress(data, this._fin, (err, buf) => {
          if (err) return cb(err);
          if (buf.length) {
            this._messageLength += buf.length;
            if (this._messageLength > this._maxPayload && this._maxPayload > 0) {
              const error = this.createError(
                RangeError,
                "Max payload size exceeded",
                false,
                1009,
                "WS_ERR_UNSUPPORTED_MESSAGE_LENGTH"
              );
              cb(error);
              return;
            }
            this._fragments.push(buf);
          }
          this.dataMessage(cb);
          if (this._state === GET_INFO) this.startLoop(cb);
        });
      }
      /**
       * Handles a data message.
       *
       * @param {Function} cb Callback
       * @private
       */
      dataMessage(cb) {
        if (!this._fin) {
          this._state = GET_INFO;
          return;
        }
        const messageLength = this._messageLength;
        const fragments = this._fragments;
        this._totalPayloadLength = 0;
        this._messageLength = 0;
        this._fragmented = 0;
        this._numFragments = 0;
        this._fragments = [];
        if (this._opcode === 2) {
          let data;
          if (this._binaryType === "nodebuffer") {
            data = concat(fragments, messageLength);
          } else if (this._binaryType === "arraybuffer") {
            data = toArrayBuffer(concat(fragments, messageLength));
          } else if (this._binaryType === "blob") {
            data = new Blob(fragments);
          } else {
            data = fragments;
          }
          if (this._allowSynchronousEvents) {
            this.emit("message", data, true);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", data, true);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        } else {
          const buf = concat(fragments, messageLength);
          if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
            const error = this.createError(
              Error,
              "invalid UTF-8 sequence",
              true,
              1007,
              "WS_ERR_INVALID_UTF8"
            );
            cb(error);
            return;
          }
          if (this._state === INFLATING || this._allowSynchronousEvents) {
            this.emit("message", buf, false);
            this._state = GET_INFO;
          } else {
            this._state = DEFER_EVENT;
            setImmediate(() => {
              this.emit("message", buf, false);
              this._state = GET_INFO;
              this.startLoop(cb);
            });
          }
        }
      }
      /**
       * Handles a control message.
       *
       * @param {Buffer} data Data to handle
       * @return {(Error|RangeError|undefined)} A possible error
       * @private
       */
      controlMessage(data, cb) {
        if (this._opcode === 8) {
          if (data.length === 0) {
            this._loop = false;
            this.emit("conclude", 1005, EMPTY_BUFFER);
            this.end();
          } else {
            const code = data.readUInt16BE(0);
            if (!isValidStatusCode(code)) {
              const error = this.createError(
                RangeError,
                `invalid status code ${code}`,
                true,
                1002,
                "WS_ERR_INVALID_CLOSE_CODE"
              );
              cb(error);
              return;
            }
            const buf = new FastBuffer(
              data.buffer,
              data.byteOffset + 2,
              data.length - 2
            );
            if (!this._skipUTF8Validation && !isValidUTF8(buf)) {
              const error = this.createError(
                Error,
                "invalid UTF-8 sequence",
                true,
                1007,
                "WS_ERR_INVALID_UTF8"
              );
              cb(error);
              return;
            }
            this._loop = false;
            this.emit("conclude", code, buf);
            this.end();
          }
          this._state = GET_INFO;
          return;
        }
        if (this._allowSynchronousEvents) {
          this.emit(this._opcode === 9 ? "ping" : "pong", data);
          this._state = GET_INFO;
        } else {
          this._state = DEFER_EVENT;
          setImmediate(() => {
            this.emit(this._opcode === 9 ? "ping" : "pong", data);
            this._state = GET_INFO;
            this.startLoop(cb);
          });
        }
      }
      /**
       * Builds an error object.
       *
       * @param {function(new:Error|RangeError)} ErrorCtor The error constructor
       * @param {String} message The error message
       * @param {Boolean} prefix Specifies whether or not to add a default prefix to
       *     `message`
       * @param {Number} statusCode The status code
       * @param {String} errorCode The exposed error code
       * @return {(Error|RangeError)} The error
       * @private
       */
      createError(ErrorCtor, message, prefix, statusCode, errorCode) {
        this._loop = false;
        this._errored = true;
        const err = new ErrorCtor(
          prefix ? `Invalid WebSocket frame: ${message}` : message
        );
        Error.captureStackTrace(err, this.createError);
        err.code = errorCode;
        err[kStatusCode] = statusCode;
        return err;
      }
    };
    module.exports = Receiver2;
  }
});

// node_modules/ws/lib/sender.js
var require_sender = __commonJS({
  "node_modules/ws/lib/sender.js"(exports, module) {
    "use strict";
    var { Duplex } = __require("stream");
    var { randomFillSync } = __require("crypto");
    var {
      types: { isUint8Array }
    } = __require("util");
    var PerMessageDeflate2 = require_permessage_deflate();
    var { EMPTY_BUFFER, kWebSocket, NOOP } = require_constants();
    var { isBlob, isValidStatusCode } = require_validation();
    var { mask: applyMask, toBuffer } = require_buffer_util();
    var kByteLength = Symbol("kByteLength");
    var maskBuffer = Buffer.alloc(4);
    var RANDOM_POOL_SIZE = 8 * 1024;
    var randomPool;
    var randomPoolPointer = RANDOM_POOL_SIZE;
    var DEFAULT = 0;
    var DEFLATING = 1;
    var GET_BLOB_DATA = 2;
    var Sender2 = class _Sender {
      /**
       * Creates a Sender instance.
       *
       * @param {Duplex} socket The connection socket
       * @param {Object} [extensions] An object containing the negotiated extensions
       * @param {Function} [generateMask] The function used to generate the masking
       *     key
       */
      constructor(socket, extensions, generateMask) {
        this._extensions = extensions || {};
        if (generateMask) {
          this._generateMask = generateMask;
          this._maskBuffer = Buffer.alloc(4);
        }
        this._socket = socket;
        this._firstFragment = true;
        this._compress = false;
        this._bufferedBytes = 0;
        this._queue = [];
        this._state = DEFAULT;
        this.onerror = NOOP;
        this[kWebSocket] = void 0;
      }
      /**
       * Frames a piece of data according to the HyBi WebSocket protocol.
       *
       * @param {(Buffer|String)} data The data to frame
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @return {(Buffer|String)[]} The framed data
       * @public
       */
      static frame(data, options) {
        let mask;
        let merge2 = false;
        let offset = 2;
        let skipMasking = false;
        if (options.mask) {
          mask = options.maskBuffer || maskBuffer;
          if (options.generateMask) {
            options.generateMask(mask);
          } else {
            if (randomPoolPointer === RANDOM_POOL_SIZE) {
              if (randomPool === void 0) {
                randomPool = Buffer.alloc(RANDOM_POOL_SIZE);
              }
              randomFillSync(randomPool, 0, RANDOM_POOL_SIZE);
              randomPoolPointer = 0;
            }
            mask[0] = randomPool[randomPoolPointer++];
            mask[1] = randomPool[randomPoolPointer++];
            mask[2] = randomPool[randomPoolPointer++];
            mask[3] = randomPool[randomPoolPointer++];
          }
          skipMasking = (mask[0] | mask[1] | mask[2] | mask[3]) === 0;
          offset = 6;
        }
        let dataLength;
        if (typeof data === "string") {
          if ((!options.mask || skipMasking) && options[kByteLength] !== void 0) {
            dataLength = options[kByteLength];
          } else {
            data = Buffer.from(data);
            dataLength = data.length;
          }
        } else {
          dataLength = data.length;
          merge2 = options.mask && options.readOnly && !skipMasking;
        }
        let payloadLength = dataLength;
        if (dataLength >= 65536) {
          offset += 8;
          payloadLength = 127;
        } else if (dataLength > 125) {
          offset += 2;
          payloadLength = 126;
        }
        const target = Buffer.allocUnsafe(merge2 ? dataLength + offset : offset);
        target[0] = options.fin ? options.opcode | 128 : options.opcode;
        if (options.rsv1) target[0] |= 64;
        target[1] = payloadLength;
        if (payloadLength === 126) {
          target.writeUInt16BE(dataLength, 2);
        } else if (payloadLength === 127) {
          target[2] = target[3] = 0;
          target.writeUIntBE(dataLength, 4, 6);
        }
        if (!options.mask) {
          return dataLength ? [target, data] : [target];
        }
        target[1] |= 128;
        target[offset - 4] = mask[0];
        target[offset - 3] = mask[1];
        target[offset - 2] = mask[2];
        target[offset - 1] = mask[3];
        if (!dataLength) return [target];
        if (skipMasking) return [target, data];
        if (merge2) {
          applyMask(data, mask, target, offset, dataLength);
          return [target];
        }
        applyMask(data, mask, data, 0, dataLength);
        return [target, data];
      }
      /**
       * Sends a close message to the other peer.
       *
       * @param {Number} [code] The status code component of the body
       * @param {(String|Buffer)} [data] The message component of the body
       * @param {Boolean} [mask=false] Specifies whether or not to mask the message
       * @param {Function} [cb] Callback
       * @public
       */
      close(code, data, mask, cb) {
        let buf;
        if (code === void 0) {
          buf = EMPTY_BUFFER;
        } else if (typeof code !== "number" || !isValidStatusCode(code)) {
          throw new TypeError("First argument must be a valid error code number");
        } else if (data === void 0 || !data.length) {
          buf = Buffer.allocUnsafe(2);
          buf.writeUInt16BE(code, 0);
        } else {
          const length = Buffer.byteLength(data);
          if (length > 123) {
            throw new RangeError("The message must not be greater than 123 bytes");
          }
          buf = Buffer.allocUnsafe(2 + length);
          buf.writeUInt16BE(code, 0);
          if (typeof data === "string") {
            buf.write(data, 2);
          } else if (isUint8Array(data)) {
            buf.set(data, 2);
          } else {
            throw new TypeError("Second argument must be a string or a Uint8Array");
          }
        }
        const options = {
          [kByteLength]: buf.length,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 8,
          readOnly: false,
          rsv1: false
        };
        if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, buf, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(buf, options), cb);
        }
      }
      /**
       * Sends a ping message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      ping(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 9,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a pong message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Boolean} [mask=false] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback
       * @public
       */
      pong(data, mask, cb) {
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (byteLength > 125) {
          throw new RangeError("The data size must not be greater than 125 bytes");
        }
        const options = {
          [kByteLength]: byteLength,
          fin: true,
          generateMask: this._generateMask,
          mask,
          maskBuffer: this._maskBuffer,
          opcode: 10,
          readOnly,
          rsv1: false
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, false, options, cb]);
          } else {
            this.getBlobData(data, false, options, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, false, options, cb]);
        } else {
          this.sendFrame(_Sender.frame(data, options), cb);
        }
      }
      /**
       * Sends a data message to the other peer.
       *
       * @param {*} data The message to send
       * @param {Object} options Options object
       * @param {Boolean} [options.binary=false] Specifies whether `data` is binary
       *     or text
       * @param {Boolean} [options.compress=false] Specifies whether or not to
       *     compress `data`
       * @param {Boolean} [options.fin=false] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Function} [cb] Callback
       * @public
       */
      send(data, options, cb) {
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        let opcode = options.binary ? 2 : 1;
        let rsv1 = options.compress;
        let byteLength;
        let readOnly;
        if (typeof data === "string") {
          byteLength = Buffer.byteLength(data);
          readOnly = false;
        } else if (isBlob(data)) {
          byteLength = data.size;
          readOnly = false;
        } else {
          data = toBuffer(data);
          byteLength = data.length;
          readOnly = toBuffer.readOnly;
        }
        if (this._firstFragment) {
          this._firstFragment = false;
          if (rsv1 && perMessageDeflate && perMessageDeflate.params[perMessageDeflate._isServer ? "server_no_context_takeover" : "client_no_context_takeover"]) {
            rsv1 = byteLength >= perMessageDeflate._threshold;
          }
          this._compress = rsv1;
        } else {
          rsv1 = false;
          opcode = 0;
        }
        if (options.fin) this._firstFragment = true;
        const opts = {
          [kByteLength]: byteLength,
          fin: options.fin,
          generateMask: this._generateMask,
          mask: options.mask,
          maskBuffer: this._maskBuffer,
          opcode,
          readOnly,
          rsv1
        };
        if (isBlob(data)) {
          if (this._state !== DEFAULT) {
            this.enqueue([this.getBlobData, data, this._compress, opts, cb]);
          } else {
            this.getBlobData(data, this._compress, opts, cb);
          }
        } else if (this._state !== DEFAULT) {
          this.enqueue([this.dispatch, data, this._compress, opts, cb]);
        } else {
          this.dispatch(data, this._compress, opts, cb);
        }
      }
      /**
       * Gets the contents of a blob as binary data.
       *
       * @param {Blob} blob The blob
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     the data
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      getBlobData(blob, compress, options, cb) {
        this._bufferedBytes += options[kByteLength];
        this._state = GET_BLOB_DATA;
        blob.arrayBuffer().then((arrayBuffer) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while the blob was being read"
            );
            process.nextTick(callCallbacks, this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          const data = toBuffer(arrayBuffer);
          if (!compress) {
            this._state = DEFAULT;
            this.sendFrame(_Sender.frame(data, options), cb);
            this.dequeue();
          } else {
            this.dispatch(data, compress, options, cb);
          }
        }).catch((err) => {
          process.nextTick(onError, this, err, cb);
        });
      }
      /**
       * Dispatches a message.
       *
       * @param {(Buffer|String)} data The message to send
       * @param {Boolean} [compress=false] Specifies whether or not to compress
       *     `data`
       * @param {Object} options Options object
       * @param {Boolean} [options.fin=false] Specifies whether or not to set the
       *     FIN bit
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Boolean} [options.mask=false] Specifies whether or not to mask
       *     `data`
       * @param {Buffer} [options.maskBuffer] The buffer used to store the masking
       *     key
       * @param {Number} options.opcode The opcode
       * @param {Boolean} [options.readOnly=false] Specifies whether `data` can be
       *     modified
       * @param {Boolean} [options.rsv1=false] Specifies whether or not to set the
       *     RSV1 bit
       * @param {Function} [cb] Callback
       * @private
       */
      dispatch(data, compress, options, cb) {
        if (!compress) {
          this.sendFrame(_Sender.frame(data, options), cb);
          return;
        }
        const perMessageDeflate = this._extensions[PerMessageDeflate2.extensionName];
        this._bufferedBytes += options[kByteLength];
        this._state = DEFLATING;
        perMessageDeflate.compress(data, options.fin, (_, buf) => {
          if (this._socket.destroyed) {
            const err = new Error(
              "The socket was closed while data was being compressed"
            );
            callCallbacks(this, err, cb);
            return;
          }
          this._bufferedBytes -= options[kByteLength];
          this._state = DEFAULT;
          options.readOnly = false;
          this.sendFrame(_Sender.frame(buf, options), cb);
          this.dequeue();
        });
      }
      /**
       * Executes queued send operations.
       *
       * @private
       */
      dequeue() {
        while (this._state === DEFAULT && this._queue.length) {
          const params = this._queue.shift();
          this._bufferedBytes -= params[3][kByteLength];
          Reflect.apply(params[0], this, params.slice(1));
        }
      }
      /**
       * Enqueues a send operation.
       *
       * @param {Array} params Send operation parameters.
       * @private
       */
      enqueue(params) {
        this._bufferedBytes += params[3][kByteLength];
        this._queue.push(params);
      }
      /**
       * Sends a frame.
       *
       * @param {(Buffer | String)[]} list The frame to send
       * @param {Function} [cb] Callback
       * @private
       */
      sendFrame(list, cb) {
        if (list.length === 2) {
          this._socket.cork();
          this._socket.write(list[0]);
          this._socket.write(list[1], cb);
          this._socket.uncork();
        } else {
          this._socket.write(list[0], cb);
        }
      }
    };
    module.exports = Sender2;
    function callCallbacks(sender2, err, cb) {
      if (typeof cb === "function") cb(err);
      for (let i = 0; i < sender2._queue.length; i++) {
        const params = sender2._queue[i];
        const callback = params[params.length - 1];
        if (typeof callback === "function") callback(err);
      }
    }
    function onError(sender2, err, cb) {
      callCallbacks(sender2, err, cb);
      sender2.onerror(err);
    }
  }
});

// node_modules/ws/lib/event-target.js
var require_event_target = __commonJS({
  "node_modules/ws/lib/event-target.js"(exports, module) {
    "use strict";
    var { kForOnEventAttribute, kListener } = require_constants();
    var kCode = Symbol("kCode");
    var kData = Symbol("kData");
    var kError = Symbol("kError");
    var kMessage = Symbol("kMessage");
    var kReason = Symbol("kReason");
    var kTarget = Symbol("kTarget");
    var kType = Symbol("kType");
    var kWasClean = Symbol("kWasClean");
    var Event = class {
      /**
       * Create a new `Event`.
       *
       * @param {String} type The name of the event
       * @throws {TypeError} If the `type` argument is not specified
       */
      constructor(type) {
        this[kTarget] = null;
        this[kType] = type;
      }
      /**
       * @type {*}
       */
      get target() {
        return this[kTarget];
      }
      /**
       * @type {String}
       */
      get type() {
        return this[kType];
      }
    };
    Object.defineProperty(Event.prototype, "target", { enumerable: true });
    Object.defineProperty(Event.prototype, "type", { enumerable: true });
    var CloseEvent = class extends Event {
      /**
       * Create a new `CloseEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {Number} [options.code=0] The status code explaining why the
       *     connection was closed
       * @param {String} [options.reason=''] A human-readable string explaining why
       *     the connection was closed
       * @param {Boolean} [options.wasClean=false] Indicates whether or not the
       *     connection was cleanly closed
       */
      constructor(type, options = {}) {
        super(type);
        this[kCode] = options.code === void 0 ? 0 : options.code;
        this[kReason] = options.reason === void 0 ? "" : options.reason;
        this[kWasClean] = options.wasClean === void 0 ? false : options.wasClean;
      }
      /**
       * @type {Number}
       */
      get code() {
        return this[kCode];
      }
      /**
       * @type {String}
       */
      get reason() {
        return this[kReason];
      }
      /**
       * @type {Boolean}
       */
      get wasClean() {
        return this[kWasClean];
      }
    };
    Object.defineProperty(CloseEvent.prototype, "code", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "reason", { enumerable: true });
    Object.defineProperty(CloseEvent.prototype, "wasClean", { enumerable: true });
    var ErrorEvent = class extends Event {
      /**
       * Create a new `ErrorEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.error=null] The error that generated this event
       * @param {String} [options.message=''] The error message
       */
      constructor(type, options = {}) {
        super(type);
        this[kError] = options.error === void 0 ? null : options.error;
        this[kMessage] = options.message === void 0 ? "" : options.message;
      }
      /**
       * @type {*}
       */
      get error() {
        return this[kError];
      }
      /**
       * @type {String}
       */
      get message() {
        return this[kMessage];
      }
    };
    Object.defineProperty(ErrorEvent.prototype, "error", { enumerable: true });
    Object.defineProperty(ErrorEvent.prototype, "message", { enumerable: true });
    var MessageEvent = class extends Event {
      /**
       * Create a new `MessageEvent`.
       *
       * @param {String} type The name of the event
       * @param {Object} [options] A dictionary object that allows for setting
       *     attributes via object members of the same name
       * @param {*} [options.data=null] The message content
       */
      constructor(type, options = {}) {
        super(type);
        this[kData] = options.data === void 0 ? null : options.data;
      }
      /**
       * @type {*}
       */
      get data() {
        return this[kData];
      }
    };
    Object.defineProperty(MessageEvent.prototype, "data", { enumerable: true });
    var EventTarget = {
      /**
       * Register an event listener.
       *
       * @param {String} type A string representing the event type to listen for
       * @param {(Function|Object)} handler The listener to add
       * @param {Object} [options] An options object specifies characteristics about
       *     the event listener
       * @param {Boolean} [options.once=false] A `Boolean` indicating that the
       *     listener should be invoked at most once after being added. If `true`,
       *     the listener would be automatically removed when invoked.
       * @public
       */
      addEventListener(type, handler, options = {}) {
        for (const listener of this.listeners(type)) {
          if (!options[kForOnEventAttribute] && listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            return;
          }
        }
        let wrapper;
        if (type === "message") {
          wrapper = function onMessage(data, isBinary) {
            const event = new MessageEvent("message", {
              data: isBinary ? data : data.toString()
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "close") {
          wrapper = function onClose(code, message) {
            const event = new CloseEvent("close", {
              code,
              reason: message.toString(),
              wasClean: this._closeFrameReceived && this._closeFrameSent
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "error") {
          wrapper = function onError(error) {
            const event = new ErrorEvent("error", {
              error,
              message: error.message
            });
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else if (type === "open") {
          wrapper = function onOpen() {
            const event = new Event("open");
            event[kTarget] = this;
            callListener(handler, this, event);
          };
        } else {
          return;
        }
        wrapper[kForOnEventAttribute] = !!options[kForOnEventAttribute];
        wrapper[kListener] = handler;
        if (options.once) {
          this.once(type, wrapper);
        } else {
          this.on(type, wrapper);
        }
      },
      /**
       * Remove an event listener.
       *
       * @param {String} type A string representing the event type to remove
       * @param {(Function|Object)} handler The listener to remove
       * @public
       */
      removeEventListener(type, handler) {
        for (const listener of this.listeners(type)) {
          if (listener[kListener] === handler && !listener[kForOnEventAttribute]) {
            this.removeListener(type, listener);
            break;
          }
        }
      }
    };
    module.exports = {
      CloseEvent,
      ErrorEvent,
      Event,
      EventTarget,
      MessageEvent
    };
    function callListener(listener, thisArg, event) {
      if (typeof listener === "object" && listener.handleEvent) {
        listener.handleEvent.call(listener, event);
      } else {
        listener.call(thisArg, event);
      }
    }
  }
});

// node_modules/ws/lib/extension.js
var require_extension = __commonJS({
  "node_modules/ws/lib/extension.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function push(dest, name, elem) {
      if (dest[name] === void 0) dest[name] = [elem];
      else dest[name].push(elem);
    }
    function parse(header) {
      const offers = /* @__PURE__ */ Object.create(null);
      let params = /* @__PURE__ */ Object.create(null);
      let mustUnescape = false;
      let isEscaping = false;
      let inQuotes = false;
      let extensionName;
      let paramName;
      let start = -1;
      let code = -1;
      let end = -1;
      let i = 0;
      for (; i < header.length; i++) {
        code = header.charCodeAt(i);
        if (extensionName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (i !== 0 && (code === 32 || code === 9)) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            const name = header.slice(start, end);
            if (code === 44) {
              push(offers, name, params);
              params = /* @__PURE__ */ Object.create(null);
            } else {
              extensionName = name;
            }
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else if (paramName === void 0) {
          if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (code === 32 || code === 9) {
            if (end === -1 && start !== -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            push(params, header.slice(start, end), true);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            start = end = -1;
          } else if (code === 61 && start !== -1 && end === -1) {
            paramName = header.slice(start, i);
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        } else {
          if (isEscaping) {
            if (tokenChars[code] !== 1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (start === -1) start = i;
            else if (!mustUnescape) mustUnescape = true;
            isEscaping = false;
          } else if (inQuotes) {
            if (tokenChars[code] === 1) {
              if (start === -1) start = i;
            } else if (code === 34 && start !== -1) {
              inQuotes = false;
              end = i;
            } else if (code === 92) {
              isEscaping = true;
            } else {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
          } else if (code === 34 && header.charCodeAt(i - 1) === 61) {
            inQuotes = true;
          } else if (end === -1 && tokenChars[code] === 1) {
            if (start === -1) start = i;
          } else if (start !== -1 && (code === 32 || code === 9)) {
            if (end === -1) end = i;
          } else if (code === 59 || code === 44) {
            if (start === -1) {
              throw new SyntaxError(`Unexpected character at index ${i}`);
            }
            if (end === -1) end = i;
            let value = header.slice(start, end);
            if (mustUnescape) {
              value = value.replace(/\\/g, "");
              mustUnescape = false;
            }
            push(params, paramName, value);
            if (code === 44) {
              push(offers, extensionName, params);
              params = /* @__PURE__ */ Object.create(null);
              extensionName = void 0;
            }
            paramName = void 0;
            start = end = -1;
          } else {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
        }
      }
      if (start === -1 || inQuotes || code === 32 || code === 9) {
        throw new SyntaxError("Unexpected end of input");
      }
      if (end === -1) end = i;
      const token = header.slice(start, end);
      if (extensionName === void 0) {
        push(offers, token, params);
      } else {
        if (paramName === void 0) {
          push(params, token, true);
        } else if (mustUnescape) {
          push(params, paramName, token.replace(/\\/g, ""));
        } else {
          push(params, paramName, token);
        }
        push(offers, extensionName, params);
      }
      return offers;
    }
    function format(extensions) {
      return Object.keys(extensions).map((extension2) => {
        let configurations = extensions[extension2];
        if (!Array.isArray(configurations)) configurations = [configurations];
        return configurations.map((params) => {
          return [extension2].concat(
            Object.keys(params).map((k) => {
              let values = params[k];
              if (!Array.isArray(values)) values = [values];
              return values.map((v) => v === true ? k : `${k}=${v}`).join("; ");
            })
          ).join("; ");
        }).join(", ");
      }).join(", ");
    }
    module.exports = { format, parse };
  }
});

// node_modules/ws/lib/websocket.js
var require_websocket = __commonJS({
  "node_modules/ws/lib/websocket.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var https = __require("https");
    var http = __require("http");
    var net = __require("net");
    var querystring = __require("querystring");
    var tls = __require("tls");
    var { randomBytes: randomBytes2, createHash: createHash3 } = __require("crypto");
    var { Duplex, Readable } = __require("stream");
    var { URL: URL2 } = __require("url");
    var PerMessageDeflate2 = require_permessage_deflate();
    var Receiver2 = require_receiver();
    var Sender2 = require_sender();
    var { isBlob } = require_validation();
    var {
      BINARY_TYPES,
      CLOSE_TIMEOUT,
      EMPTY_BUFFER,
      GUID,
      kForOnEventAttribute,
      kListener,
      kStatusCode,
      kWebSocket,
      NOOP
    } = require_constants();
    var {
      EventTarget: { addEventListener, removeEventListener }
    } = require_event_target();
    var { format, parse } = require_extension();
    var { toBuffer } = require_buffer_util();
    var kAborted = Symbol("kAborted");
    var protocolVersions = [8, 13];
    var readyStates = ["CONNECTING", "OPEN", "CLOSING", "CLOSED"];
    var subprotocolRegex = /^[!#$%&'*+\-.0-9A-Z^_`|a-z~]+$/;
    var WebSocket2 = class _WebSocket extends EventEmitter {
      /**
       * Create a new `WebSocket`.
       *
       * @param {(String|URL)} address The URL to which to connect
       * @param {(String|String[])} [protocols] The subprotocols
       * @param {Object} [options] Connection options
       */
      constructor(address, protocols, options) {
        super();
        this._binaryType = BINARY_TYPES[0];
        this._closeCode = 1006;
        this._closeFrameReceived = false;
        this._closeFrameSent = false;
        this._closeMessage = EMPTY_BUFFER;
        this._closeTimer = null;
        this._errorEmitted = false;
        this._extensions = {};
        this._paused = false;
        this._protocol = "";
        this._readyState = _WebSocket.CONNECTING;
        this._receiver = null;
        this._sender = null;
        this._socket = null;
        if (address !== null) {
          this._bufferedAmount = 0;
          this._isServer = false;
          this._redirects = 0;
          if (protocols === void 0) {
            if (!options || options.protocols === void 0) {
              protocols = [];
            } else if (Array.isArray(options.protocols)) {
              protocols = options.protocols;
            } else {
              protocols = [options.protocols];
            }
          } else if (!Array.isArray(protocols)) {
            if (typeof protocols === "object" && protocols !== null) {
              options = protocols;
              if (options.protocols === void 0) {
                protocols = [];
              } else if (Array.isArray(options.protocols)) {
                protocols = options.protocols;
              } else {
                protocols = [options.protocols];
              }
            } else {
              protocols = [protocols];
            }
          }
          options = initAsClient(this, address, protocols, options);
        } else {
          this._isServer = true;
        }
        if (options.autoPong) {
          this._autoPong = true;
          this._autoPongComplete = () => autoPongComplete(this);
          this._pendingAutoPongs = 0;
          this._maxPendingAutoPongs = options.maxPendingAutoPongs | 0;
        }
        this._closeTimeout = options.closeTimeout;
      }
      /**
       * For historical reasons, the custom "nodebuffer" type is used by the default
       * instead of "blob".
       *
       * @type {String}
       */
      get binaryType() {
        return this._binaryType;
      }
      set binaryType(type) {
        if (!BINARY_TYPES.includes(type)) return;
        this._binaryType = type;
        if (this._receiver) this._receiver._binaryType = type;
      }
      /**
       * @type {Number}
       */
      get bufferedAmount() {
        if (!this._socket) return this._bufferedAmount;
        return this._socket._writableState.length + this._sender._bufferedBytes;
      }
      /**
       * @type {String}
       */
      get extensions() {
        return Object.keys(this._extensions).join();
      }
      /**
       * @type {Boolean}
       */
      get isPaused() {
        return this._paused;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onclose() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onerror() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onopen() {
        return null;
      }
      /**
       * @type {Function}
       */
      /* istanbul ignore next */
      get onmessage() {
        return null;
      }
      /**
       * @type {String}
       */
      get protocol() {
        return this._protocol;
      }
      /**
       * @type {Number}
       */
      get readyState() {
        return this._readyState;
      }
      /**
       * @type {String}
       */
      get url() {
        return this._url;
      }
      /**
       * Set up the socket and the internal resources.
       *
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Object} options Options object
       * @param {Boolean} [options.allowSynchronousEvents=false] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Function} [options.generateMask] The function used to generate the
       *     masking key
       * @param {Number} [options.maxBufferedChunks=0] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=0] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=0] The maximum allowed message size
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @private
       */
      setSocket(socket, head, options) {
        const receiver = new Receiver2({
          allowSynchronousEvents: options.allowSynchronousEvents,
          binaryType: this.binaryType,
          extensions: this._extensions,
          isServer: this._isServer,
          maxBufferedChunks: options.maxBufferedChunks,
          maxFragments: options.maxFragments,
          maxPayload: options.maxPayload,
          skipUTF8Validation: options.skipUTF8Validation
        });
        const sender2 = new Sender2(socket, this._extensions, options.generateMask);
        this._receiver = receiver;
        this._sender = sender2;
        this._socket = socket;
        receiver[kWebSocket] = this;
        sender2[kWebSocket] = this;
        socket[kWebSocket] = this;
        receiver.on("conclude", receiverOnConclude);
        receiver.on("drain", receiverOnDrain);
        receiver.on("error", receiverOnError);
        receiver.on("message", receiverOnMessage);
        receiver.on("ping", receiverOnPing);
        receiver.on("pong", receiverOnPong);
        sender2.onerror = senderOnError;
        if (socket.setTimeout) socket.setTimeout(0);
        if (socket.setNoDelay) socket.setNoDelay();
        if (head.length > 0) socket.unshift(head);
        socket.on("close", socketOnClose);
        socket.on("data", socketOnData);
        socket.on("end", socketOnEnd);
        socket.on("error", socketOnError);
        this._readyState = _WebSocket.OPEN;
        this.emit("open");
      }
      /**
       * Emit the `'close'` event.
       *
       * @private
       */
      emitClose() {
        if (!this._socket) {
          this._readyState = _WebSocket.CLOSED;
          this.emit("close", this._closeCode, this._closeMessage);
          return;
        }
        if (this._extensions[PerMessageDeflate2.extensionName]) {
          this._extensions[PerMessageDeflate2.extensionName].cleanup();
        }
        this._receiver.removeAllListeners();
        this._readyState = _WebSocket.CLOSED;
        this.emit("close", this._closeCode, this._closeMessage);
      }
      /**
       * Start a closing handshake.
       *
       *          +----------+   +-----------+   +----------+
       *     - - -|ws.close()|-->|close frame|-->|ws.close()|- - -
       *    |     +----------+   +-----------+   +----------+     |
       *          +----------+   +-----------+         |
       * CLOSING  |ws.close()|<--|close frame|<--+-----+       CLOSING
       *          +----------+   +-----------+   |
       *    |           |                        |   +---+        |
       *                +------------------------+-->|fin| - - - -
       *    |         +---+                      |   +---+
       *     - - - - -|fin|<---------------------+
       *              +---+
       *
       * @param {Number} [code] Status code explaining why the connection is closing
       * @param {(String|Buffer)} [data] The reason why the connection is
       *     closing
       * @public
       */
      close(code, data) {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this.readyState === _WebSocket.CLOSING) {
          if (this._closeFrameSent && (this._closeFrameReceived || this._receiver._writableState.errorEmitted)) {
            this._socket.end();
          }
          return;
        }
        this._sender.close(code, data, !this._isServer, (err) => {
          if (err) return;
          this._closeFrameSent = true;
          if (this._closeFrameReceived || this._receiver._writableState.errorEmitted) {
            this._socket.end();
          }
        });
        this._readyState = _WebSocket.CLOSING;
        setCloseTimer(this);
      }
      /**
       * Pause the socket.
       *
       * @public
       */
      pause() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = true;
        this._socket.pause();
      }
      /**
       * Send a ping.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the ping is sent
       * @public
       */
      ping(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.ping(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Send a pong.
       *
       * @param {*} [data] The data to send
       * @param {Boolean} [mask] Indicates whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when the pong is sent
       * @public
       */
      pong(data, mask, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof data === "function") {
          cb = data;
          data = mask = void 0;
        } else if (typeof mask === "function") {
          cb = mask;
          mask = void 0;
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        if (mask === void 0) mask = !this._isServer;
        this._sender.pong(data || EMPTY_BUFFER, mask, cb);
      }
      /**
       * Resume the socket.
       *
       * @public
       */
      resume() {
        if (this.readyState === _WebSocket.CONNECTING || this.readyState === _WebSocket.CLOSED) {
          return;
        }
        this._paused = false;
        if (!this._receiver._writableState.needDrain) this._socket.resume();
      }
      /**
       * Send a data message.
       *
       * @param {*} data The message to send
       * @param {Object} [options] Options object
       * @param {Boolean} [options.binary] Specifies whether `data` is binary or
       *     text
       * @param {Boolean} [options.compress] Specifies whether or not to compress
       *     `data`
       * @param {Boolean} [options.fin=true] Specifies whether the fragment is the
       *     last one
       * @param {Boolean} [options.mask] Specifies whether or not to mask `data`
       * @param {Function} [cb] Callback which is executed when data is written out
       * @public
       */
      send(data, options, cb) {
        if (this.readyState === _WebSocket.CONNECTING) {
          throw new Error("WebSocket is not open: readyState 0 (CONNECTING)");
        }
        if (typeof options === "function") {
          cb = options;
          options = {};
        }
        if (typeof data === "number") data = data.toString();
        if (this.readyState !== _WebSocket.OPEN) {
          sendAfterClose(this, data, cb);
          return;
        }
        const opts = {
          binary: typeof data !== "string",
          mask: !this._isServer,
          compress: true,
          fin: true,
          ...options
        };
        if (!this._extensions[PerMessageDeflate2.extensionName]) {
          opts.compress = false;
        }
        this._sender.send(data || EMPTY_BUFFER, opts, cb);
      }
      /**
       * Forcibly close the connection.
       *
       * @public
       */
      terminate() {
        if (this.readyState === _WebSocket.CLOSED) return;
        if (this.readyState === _WebSocket.CONNECTING) {
          const msg = "WebSocket was closed before the connection was established";
          abortHandshake(this, this._req, msg);
          return;
        }
        if (this._socket) {
          this._readyState = _WebSocket.CLOSING;
          this._socket.destroy();
        }
      }
    };
    Object.defineProperty(WebSocket2, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2.prototype, "CONNECTING", {
      enumerable: true,
      value: readyStates.indexOf("CONNECTING")
    });
    Object.defineProperty(WebSocket2, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2.prototype, "OPEN", {
      enumerable: true,
      value: readyStates.indexOf("OPEN")
    });
    Object.defineProperty(WebSocket2, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSING", {
      enumerable: true,
      value: readyStates.indexOf("CLOSING")
    });
    Object.defineProperty(WebSocket2, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    Object.defineProperty(WebSocket2.prototype, "CLOSED", {
      enumerable: true,
      value: readyStates.indexOf("CLOSED")
    });
    [
      "binaryType",
      "bufferedAmount",
      "extensions",
      "isPaused",
      "protocol",
      "readyState",
      "url"
    ].forEach((property) => {
      Object.defineProperty(WebSocket2.prototype, property, { enumerable: true });
    });
    ["open", "error", "close", "message"].forEach((method) => {
      Object.defineProperty(WebSocket2.prototype, `on${method}`, {
        enumerable: true,
        get() {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) return listener[kListener];
          }
          return null;
        },
        set(handler) {
          for (const listener of this.listeners(method)) {
            if (listener[kForOnEventAttribute]) {
              this.removeListener(method, listener);
              break;
            }
          }
          if (typeof handler !== "function") return;
          this.addEventListener(method, handler, {
            [kForOnEventAttribute]: true
          });
        }
      });
    });
    WebSocket2.prototype.addEventListener = addEventListener;
    WebSocket2.prototype.removeEventListener = removeEventListener;
    module.exports = WebSocket2;
    function initAsClient(websocket, address, protocols, options) {
      const opts = {
        allowSynchronousEvents: true,
        autoPong: true,
        closeTimeout: CLOSE_TIMEOUT,
        protocolVersion: protocolVersions[1],
        maxBufferedChunks: 256 * 1024,
        maxFragments: 16 * 1024,
        maxPayload: 100 * 1024 * 1024,
        maxPendingAutoPongs: 60,
        skipUTF8Validation: false,
        perMessageDeflate: true,
        followRedirects: false,
        maxRedirects: 10,
        ...options,
        socketPath: void 0,
        hostname: void 0,
        protocol: void 0,
        protocols: void 0,
        timeout: void 0,
        method: "GET",
        host: void 0,
        path: void 0,
        port: void 0
      };
      if (!protocolVersions.includes(opts.protocolVersion)) {
        throw new RangeError(
          `Unsupported protocol version: ${opts.protocolVersion} (supported versions: ${protocolVersions.join(", ")})`
        );
      }
      let parsedUrl;
      if (address instanceof URL2) {
        parsedUrl = address;
      } else {
        try {
          parsedUrl = new URL2(address);
        } catch {
          throw new SyntaxError(`Invalid URL: ${address}`);
        }
      }
      if (parsedUrl.protocol === "http:" || parsedUrl.protocol === "https:") {
        parsedUrl = new URL2(parsedUrl);
        parsedUrl.protocol = parsedUrl.protocol === "http:" ? "ws:" : "wss:";
      }
      websocket._url = parsedUrl.href;
      const isSecure = parsedUrl.protocol === "wss:";
      const isIpcUrl = parsedUrl.protocol === "ws+unix:";
      let invalidUrlMessage;
      if (parsedUrl.protocol !== "ws:" && !isSecure && !isIpcUrl) {
        invalidUrlMessage = `The URL's protocol must be one of "ws:", "wss:", "http:", "https:", or "ws+unix:"`;
      } else if (isIpcUrl && !parsedUrl.pathname) {
        invalidUrlMessage = "The URL's pathname is empty";
      } else if (parsedUrl.hash) {
        invalidUrlMessage = "The URL contains a fragment identifier";
      }
      if (invalidUrlMessage) {
        const err = new SyntaxError(invalidUrlMessage);
        if (websocket._redirects === 0) {
          throw err;
        } else {
          emitErrorAndClose(websocket, err);
          return;
        }
      }
      const defaultPort = isSecure ? 443 : 80;
      const key = randomBytes2(16).toString("base64");
      const request = isSecure ? https.request : http.request;
      const protocolSet = /* @__PURE__ */ new Set();
      let perMessageDeflate;
      opts.createConnection = opts.createConnection || (isSecure ? tlsConnect : netConnect);
      opts.defaultPort = opts.defaultPort || defaultPort;
      opts.port = parsedUrl.port || defaultPort;
      opts.host = parsedUrl.hostname.startsWith("[") ? parsedUrl.hostname.slice(1, -1) : parsedUrl.hostname;
      opts.headers = {
        ...opts.headers,
        "Sec-WebSocket-Version": opts.protocolVersion,
        "Sec-WebSocket-Key": key,
        Connection: "Upgrade",
        Upgrade: "websocket"
      };
      opts.path = parsedUrl.pathname + parsedUrl.search;
      opts.timeout = opts.handshakeTimeout;
      if (opts.perMessageDeflate) {
        perMessageDeflate = new PerMessageDeflate2({
          ...opts.perMessageDeflate,
          isServer: false,
          maxPayload: opts.maxPayload
        });
        opts.headers["Sec-WebSocket-Extensions"] = format({
          [PerMessageDeflate2.extensionName]: perMessageDeflate.offer()
        });
      }
      if (protocols.length) {
        for (const protocol of protocols) {
          if (typeof protocol !== "string" || !subprotocolRegex.test(protocol) || protocolSet.has(protocol)) {
            throw new SyntaxError(
              "An invalid or duplicated subprotocol was specified"
            );
          }
          protocolSet.add(protocol);
        }
        opts.headers["Sec-WebSocket-Protocol"] = protocols.join(",");
      }
      if (opts.origin) {
        if (opts.protocolVersion < 13) {
          opts.headers["Sec-WebSocket-Origin"] = opts.origin;
        } else {
          opts.headers.Origin = opts.origin;
        }
      }
      if (parsedUrl.username || parsedUrl.password) {
        const username = querystring.unescape(parsedUrl.username);
        const password = querystring.unescape(parsedUrl.password);
        opts.auth = `${username}:${password}`;
      }
      if (isIpcUrl) {
        const i = opts.path.indexOf(":");
        if (i === -1) {
          opts.socketPath = opts.path;
          opts.path = "";
        } else {
          opts.socketPath = opts.path.slice(0, i);
          opts.path = opts.path.slice(i + 1);
        }
      }
      let req;
      if (opts.followRedirects) {
        if (websocket._redirects === 0) {
          websocket._originalIpc = isIpcUrl;
          websocket._originalSecure = isSecure;
          websocket._originalHostOrSocketPath = isIpcUrl ? opts.socketPath : parsedUrl.host;
          const headers = options && options.headers;
          options = { ...options, headers: {} };
          if (headers) {
            for (const [key2, value] of Object.entries(headers)) {
              options.headers[key2.toLowerCase()] = value;
            }
          }
        } else if (websocket.listenerCount("redirect") === 0) {
          const isSameHost = isIpcUrl ? websocket._originalIpc ? opts.socketPath === websocket._originalHostOrSocketPath : false : websocket._originalIpc ? false : parsedUrl.host === websocket._originalHostOrSocketPath;
          if (!isSameHost || websocket._originalSecure && !isSecure) {
            delete opts.headers.authorization;
            delete opts.headers.cookie;
            if (!isSameHost) delete opts.headers.host;
            opts.auth = void 0;
          }
        }
        if (opts.auth && !options.headers.authorization) {
          options.headers.authorization = "Basic " + Buffer.from(opts.auth).toString("base64");
        }
        try {
          req = websocket._req = request(opts);
        } catch (err) {
          if (websocket._redirects === 0) throw err;
          emitErrorAndClose(websocket, err);
          return;
        }
        if (websocket._redirects) {
          websocket.emit("redirect", websocket.url, req);
        }
      } else {
        req = websocket._req = request(opts);
      }
      if (opts.timeout) {
        req.on("timeout", () => {
          abortHandshake(websocket, req, "Opening handshake has timed out");
        });
      }
      req.on("error", (err) => {
        if (req === null || req[kAborted]) return;
        req = websocket._req = null;
        emitErrorAndClose(websocket, err);
      });
      req.on("information", (info) => {
        if (req[kAborted]) return;
        abortHandshake(
          websocket,
          req,
          `Unexpected server response: ${info.statusCode}`
        );
      });
      req.on("response", (res) => {
        if (req[kAborted]) return;
        const location = res.headers.location;
        const statusCode = res.statusCode;
        if (location && opts.followRedirects && statusCode >= 300 && statusCode < 400) {
          if (++websocket._redirects > opts.maxRedirects) {
            abortHandshake(websocket, req, "Maximum redirects exceeded");
            return;
          }
          req.abort();
          let addr;
          try {
            addr = new URL2(location, address);
          } catch (e) {
            const err = new SyntaxError(`Invalid URL: ${location}`);
            emitErrorAndClose(websocket, err);
            return;
          }
          initAsClient(websocket, addr, protocols, options);
        } else if (!websocket.emit("unexpected-response", req, res)) {
          abortHandshake(
            websocket,
            req,
            `Unexpected server response: ${res.statusCode}`
          );
        }
      });
      req.on("upgrade", (res, socket, head) => {
        if (req[kAborted]) return;
        websocket.emit("upgrade", res);
        if (websocket.readyState !== WebSocket2.CONNECTING) return;
        req = websocket._req = null;
        const upgrade = res.headers.upgrade;
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          abortHandshake(websocket, socket, "Invalid Upgrade header");
          return;
        }
        const digest = createHash3("sha1").update(key + GUID).digest("base64");
        if (res.headers["sec-websocket-accept"] !== digest) {
          abortHandshake(websocket, socket, "Invalid Sec-WebSocket-Accept header");
          return;
        }
        const serverProt = res.headers["sec-websocket-protocol"];
        let protError;
        if (serverProt !== void 0) {
          if (!protocolSet.size) {
            protError = "Server sent a subprotocol but none was requested";
          } else if (!protocolSet.has(serverProt)) {
            protError = "Server sent an invalid subprotocol";
          }
        } else if (protocolSet.size) {
          protError = "Server sent no subprotocol";
        }
        if (protError) {
          abortHandshake(websocket, socket, protError);
          return;
        }
        if (serverProt) websocket._protocol = serverProt;
        const secWebSocketExtensions = res.headers["sec-websocket-extensions"];
        if (secWebSocketExtensions !== void 0) {
          if (!perMessageDeflate) {
            const message = "Server sent a Sec-WebSocket-Extensions header but no extension was requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          let extensions;
          try {
            extensions = parse(secWebSocketExtensions);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          const extensionNames = Object.keys(extensions);
          if (extensionNames.length !== 1 || extensionNames[0] !== PerMessageDeflate2.extensionName) {
            const message = "Server indicated an extension that was not requested";
            abortHandshake(websocket, socket, message);
            return;
          }
          try {
            perMessageDeflate.accept(extensions[PerMessageDeflate2.extensionName]);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Extensions header";
            abortHandshake(websocket, socket, message);
            return;
          }
          websocket._extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
        }
        websocket.setSocket(socket, head, {
          allowSynchronousEvents: opts.allowSynchronousEvents,
          generateMask: opts.generateMask,
          maxBufferedChunks: opts.maxBufferedChunks,
          maxFragments: opts.maxFragments,
          maxPayload: opts.maxPayload,
          skipUTF8Validation: opts.skipUTF8Validation
        });
      });
      if (opts.finishRequest) {
        opts.finishRequest(req, websocket);
      } else {
        req.end();
      }
      return opts;
    }
    function emitErrorAndClose(websocket, err) {
      websocket._readyState = WebSocket2.CLOSING;
      websocket._errorEmitted = true;
      websocket.emit("error", err);
      websocket.emitClose();
    }
    function netConnect(options) {
      options.path = options.socketPath;
      return net.connect(options);
    }
    function tlsConnect(options) {
      options.path = void 0;
      if (!options.servername && options.servername !== "") {
        options.servername = net.isIP(options.host) ? "" : options.host;
      }
      return tls.connect(options);
    }
    function abortHandshake(websocket, stream, message) {
      websocket._readyState = WebSocket2.CLOSING;
      const err = new Error(message);
      Error.captureStackTrace(err, abortHandshake);
      if (stream.setHeader) {
        stream[kAborted] = true;
        stream.abort();
        if (stream.socket && !stream.socket.destroyed) {
          stream.socket.destroy();
        }
        process.nextTick(emitErrorAndClose, websocket, err);
      } else {
        stream.destroy(err);
        stream.once("error", websocket.emit.bind(websocket, "error"));
        stream.once("close", websocket.emitClose.bind(websocket));
      }
    }
    function sendAfterClose(websocket, data, cb) {
      if (data) {
        const length = isBlob(data) ? data.size : toBuffer(data).length;
        if (websocket._socket) websocket._sender._bufferedBytes += length;
        else websocket._bufferedAmount += length;
      }
      if (cb) {
        const err = new Error(
          `WebSocket is not open: readyState ${websocket.readyState} (${readyStates[websocket.readyState]})`
        );
        process.nextTick(cb, err);
      }
    }
    function receiverOnConclude(code, reason) {
      const websocket = this[kWebSocket];
      websocket._closeFrameReceived = true;
      websocket._closeCode = code;
      if (reason.length === 0) {
        websocket._closeMessage = EMPTY_BUFFER;
      } else {
        websocket._closeMessage = Buffer.allocUnsafeSlow(reason.length);
        websocket._closeMessage.set(reason);
      }
      if (websocket._socket[kWebSocket] === void 0) return;
      websocket._socket.removeListener("data", socketOnData);
      process.nextTick(resume, websocket._socket);
      if (code === 1005) websocket.close();
      else websocket.close(code, reason);
    }
    function receiverOnDrain() {
      const websocket = this[kWebSocket];
      if (!websocket.isPaused) websocket._socket.resume();
    }
    function receiverOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket._socket[kWebSocket] !== void 0) {
        websocket._socket.removeListener("data", socketOnData);
        process.nextTick(resume, websocket._socket);
        websocket.close(err[kStatusCode]);
      }
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function receiverOnFinish() {
      this[kWebSocket].emitClose();
    }
    function receiverOnMessage(data, isBinary) {
      this[kWebSocket].emit("message", data, isBinary);
    }
    function receiverOnPing(data) {
      const websocket = this[kWebSocket];
      if (websocket._autoPong && websocket.readyState === WebSocket2.OPEN) {
        if (websocket._maxPendingAutoPongs > 0 && websocket._pendingAutoPongs >= websocket._maxPendingAutoPongs) {
          websocket.terminate();
        } else {
          websocket._pendingAutoPongs++;
          websocket.pong(data, !this._isServer, websocket._autoPongComplete);
        }
      }
      websocket.emit("ping", data);
    }
    function autoPongComplete(websocket) {
      websocket._pendingAutoPongs--;
    }
    function receiverOnPong(data) {
      this[kWebSocket].emit("pong", data);
    }
    function resume(stream) {
      stream.resume();
    }
    function senderOnError(err) {
      const websocket = this[kWebSocket];
      if (websocket.readyState === WebSocket2.CLOSED) return;
      if (websocket.readyState === WebSocket2.OPEN) {
        websocket._readyState = WebSocket2.CLOSING;
        setCloseTimer(websocket);
      }
      this._socket.end();
      if (!websocket._errorEmitted) {
        websocket._errorEmitted = true;
        websocket.emit("error", err);
      }
    }
    function setCloseTimer(websocket) {
      websocket._closeTimer = setTimeout(
        websocket._socket.destroy.bind(websocket._socket),
        websocket._closeTimeout
      );
    }
    function socketOnClose() {
      const websocket = this[kWebSocket];
      this.removeListener("close", socketOnClose);
      this.removeListener("data", socketOnData);
      this.removeListener("end", socketOnEnd);
      websocket._readyState = WebSocket2.CLOSING;
      if (!this._readableState.endEmitted && !websocket._closeFrameReceived && !websocket._receiver._writableState.errorEmitted && this._readableState.length !== 0) {
        const chunk = this.read(this._readableState.length);
        websocket._receiver.write(chunk);
      }
      websocket._receiver.end();
      this[kWebSocket] = void 0;
      clearTimeout(websocket._closeTimer);
      if (websocket._receiver._writableState.finished || websocket._receiver._writableState.errorEmitted) {
        websocket.emitClose();
      } else {
        websocket._receiver.on("error", receiverOnFinish);
        websocket._receiver.on("finish", receiverOnFinish);
      }
    }
    function socketOnData(chunk) {
      if (!this[kWebSocket]._receiver.write(chunk)) {
        this.pause();
      }
    }
    function socketOnEnd() {
      const websocket = this[kWebSocket];
      websocket._readyState = WebSocket2.CLOSING;
      websocket._receiver.end();
      this.end();
    }
    function socketOnError() {
      const websocket = this[kWebSocket];
      this.removeListener("error", socketOnError);
      this.on("error", NOOP);
      if (websocket) {
        websocket._readyState = WebSocket2.CLOSING;
        this.destroy();
      }
    }
  }
});

// node_modules/ws/lib/stream.js
var require_stream = __commonJS({
  "node_modules/ws/lib/stream.js"(exports, module) {
    "use strict";
    var WebSocket2 = require_websocket();
    var { Duplex } = __require("stream");
    function emitClose(stream) {
      stream.emit("close");
    }
    function duplexOnEnd() {
      if (!this.destroyed && this._writableState.finished) {
        this.destroy();
      }
    }
    function duplexOnError(err) {
      this.removeListener("error", duplexOnError);
      this.destroy();
      if (this.listenerCount("error") === 0) {
        this.emit("error", err);
      }
    }
    function createWebSocketStream2(ws, options) {
      let terminateOnDestroy = true;
      const duplex = new Duplex({
        ...options,
        autoDestroy: false,
        emitClose: false,
        objectMode: false,
        writableObjectMode: false
      });
      ws.on("message", function message(msg, isBinary) {
        const data = !isBinary && duplex._readableState.objectMode ? msg.toString() : msg;
        if (!duplex.push(data)) ws.pause();
      });
      ws.once("error", function error(err) {
        if (duplex.destroyed) return;
        terminateOnDestroy = false;
        duplex.destroy(err);
      });
      ws.once("close", function close() {
        if (duplex.destroyed) return;
        duplex.push(null);
      });
      duplex._destroy = function(err, callback) {
        if (ws.readyState === ws.CLOSED) {
          callback(err);
          process.nextTick(emitClose, duplex);
          return;
        }
        let called = false;
        ws.once("error", function error(err2) {
          called = true;
          callback(err2);
        });
        ws.once("close", function close() {
          if (!called) callback(err);
          process.nextTick(emitClose, duplex);
        });
        if (terminateOnDestroy) ws.terminate();
      };
      duplex._final = function(callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._final(callback);
          });
          return;
        }
        if (ws._socket === null) return;
        if (ws._socket._writableState.finished) {
          callback();
          if (duplex._readableState.endEmitted) duplex.destroy();
        } else {
          ws._socket.once("finish", function finish() {
            callback();
          });
          ws.close();
        }
      };
      duplex._read = function() {
        if (ws.isPaused) ws.resume();
      };
      duplex._write = function(chunk, encoding, callback) {
        if (ws.readyState === ws.CONNECTING) {
          ws.once("open", function open() {
            duplex._write(chunk, encoding, callback);
          });
          return;
        }
        ws.send(chunk, callback);
      };
      duplex.on("end", duplexOnEnd);
      duplex.on("error", duplexOnError);
      return duplex;
    }
    module.exports = createWebSocketStream2;
  }
});

// node_modules/ws/lib/subprotocol.js
var require_subprotocol = __commonJS({
  "node_modules/ws/lib/subprotocol.js"(exports, module) {
    "use strict";
    var { tokenChars } = require_validation();
    function parse(header) {
      const protocols = /* @__PURE__ */ new Set();
      let start = -1;
      let end = -1;
      let i = 0;
      for (i; i < header.length; i++) {
        const code = header.charCodeAt(i);
        if (end === -1 && tokenChars[code] === 1) {
          if (start === -1) start = i;
        } else if (i !== 0 && (code === 32 || code === 9)) {
          if (end === -1 && start !== -1) end = i;
        } else if (code === 44) {
          if (start === -1) {
            throw new SyntaxError(`Unexpected character at index ${i}`);
          }
          if (end === -1) end = i;
          const protocol2 = header.slice(start, end);
          if (protocols.has(protocol2)) {
            throw new SyntaxError(`The "${protocol2}" subprotocol is duplicated`);
          }
          protocols.add(protocol2);
          start = end = -1;
        } else {
          throw new SyntaxError(`Unexpected character at index ${i}`);
        }
      }
      if (start === -1 || end !== -1) {
        throw new SyntaxError("Unexpected end of input");
      }
      const protocol = header.slice(start, i);
      if (protocols.has(protocol)) {
        throw new SyntaxError(`The "${protocol}" subprotocol is duplicated`);
      }
      protocols.add(protocol);
      return protocols;
    }
    module.exports = { parse };
  }
});

// node_modules/ws/lib/websocket-server.js
var require_websocket_server = __commonJS({
  "node_modules/ws/lib/websocket-server.js"(exports, module) {
    "use strict";
    var EventEmitter = __require("events");
    var http = __require("http");
    var { Duplex } = __require("stream");
    var { createHash: createHash3 } = __require("crypto");
    var extension2 = require_extension();
    var PerMessageDeflate2 = require_permessage_deflate();
    var subprotocol2 = require_subprotocol();
    var WebSocket2 = require_websocket();
    var { CLOSE_TIMEOUT, GUID, kWebSocket } = require_constants();
    var keyRegex = /^[+/0-9A-Za-z]{22}==$/;
    var RUNNING = 0;
    var CLOSING = 1;
    var CLOSED = 2;
    var WebSocketServer2 = class extends EventEmitter {
      /**
       * Create a `WebSocketServer` instance.
       *
       * @param {Object} options Configuration options
       * @param {Boolean} [options.allowSynchronousEvents=true] Specifies whether
       *     any of the `'message'`, `'ping'`, and `'pong'` events can be emitted
       *     multiple times in the same tick
       * @param {Boolean} [options.autoPong=true] Specifies whether or not to
       *     automatically send a pong in response to a ping
       * @param {Number} [options.backlog=511] The maximum length of the queue of
       *     pending connections
       * @param {Boolean} [options.clientTracking=true] Specifies whether or not to
       *     track clients
       * @param {Number} [options.closeTimeout=30000] Duration in milliseconds to
       *     wait for the closing handshake to finish after `websocket.close()` is
       *     called
       * @param {Function} [options.handleProtocols] A hook to handle protocols
       * @param {String} [options.host] The hostname where to bind the server
       * @param {Number} [options.maxBufferedChunks=262144] The maximum number of
       *     buffered data chunks
       * @param {Number} [options.maxFragments=16384] The maximum number of message
       *     fragments
       * @param {Number} [options.maxPayload=104857600] The maximum allowed message
       *     size
       * @param {Number} [options.maxPendingAutoPongs=60] The maximum number of
       *     pending automatic pongs
       * @param {Boolean} [options.noServer=false] Enable no server mode
       * @param {String} [options.path] Accept only connections matching this path
       * @param {(Boolean|Object)} [options.perMessageDeflate=false] Enable/disable
       *     permessage-deflate
       * @param {Number} [options.port] The port where to bind the server
       * @param {(http.Server|https.Server)} [options.server] A pre-created HTTP/S
       *     server to use
       * @param {Boolean} [options.skipUTF8Validation=false] Specifies whether or
       *     not to skip UTF-8 validation for text and close messages
       * @param {Function} [options.verifyClient] A hook to reject connections
       * @param {Function} [options.WebSocket=WebSocket] Specifies the `WebSocket`
       *     class to use. It must be the `WebSocket` class or class that extends it
       * @param {Function} [callback] A listener for the `listening` event
       */
      constructor(options, callback) {
        super();
        options = {
          allowSynchronousEvents: true,
          autoPong: true,
          maxBufferedChunks: 256 * 1024,
          maxFragments: 16 * 1024,
          maxPayload: 100 * 1024 * 1024,
          maxPendingAutoPongs: 60,
          skipUTF8Validation: false,
          perMessageDeflate: false,
          handleProtocols: null,
          clientTracking: true,
          closeTimeout: CLOSE_TIMEOUT,
          verifyClient: null,
          noServer: false,
          backlog: null,
          // use default (511 as implemented in net.js)
          server: null,
          host: null,
          path: null,
          port: null,
          WebSocket: WebSocket2,
          ...options
        };
        if (options.port == null && !options.server && !options.noServer || options.port != null && (options.server || options.noServer) || options.server && options.noServer) {
          throw new TypeError(
            'One and only one of the "port", "server", or "noServer" options must be specified'
          );
        }
        if (options.port != null) {
          this._server = http.createServer((req, res) => {
            const body = http.STATUS_CODES[426];
            res.writeHead(426, {
              Connection: "Upgrade",
              "Content-Length": body.length,
              "Content-Type": "text/plain",
              Upgrade: "websocket"
            });
            res.end(body);
          });
          this._server.listen(
            options.port,
            options.host,
            options.backlog,
            callback
          );
        } else if (options.server) {
          this._server = options.server;
        }
        if (this._server) {
          const emitConnection = this.emit.bind(this, "connection");
          this._removeListeners = addListeners(this._server, {
            listening: this.emit.bind(this, "listening"),
            error: this.emit.bind(this, "error"),
            upgrade: (req, socket, head) => {
              this.handleUpgrade(req, socket, head, emitConnection);
            }
          });
        }
        if (options.perMessageDeflate === true) options.perMessageDeflate = {};
        if (options.clientTracking) {
          this.clients = /* @__PURE__ */ new Set();
          this._shouldEmitClose = false;
        }
        this.options = options;
        this._state = RUNNING;
      }
      /**
       * Returns the bound address, the address family name, and port of the server
       * as reported by the operating system if listening on an IP socket.
       * If the server is listening on a pipe or UNIX domain socket, the name is
       * returned as a string.
       *
       * @return {(Object|String|null)} The address of the server
       * @public
       */
      address() {
        if (this.options.noServer) {
          throw new Error('The server is operating in "noServer" mode');
        }
        if (!this._server) return null;
        return this._server.address();
      }
      /**
       * Stop the server from accepting new connections and emit the `'close'` event
       * when all existing connections are closed.
       *
       * @param {Function} [cb] A one-time listener for the `'close'` event
       * @public
       */
      close(cb) {
        if (this._state === CLOSED) {
          if (cb) {
            this.once("close", () => {
              cb(new Error("The server is not running"));
            });
          }
          process.nextTick(emitClose, this);
          return;
        }
        if (cb) this.once("close", cb);
        if (this._state === CLOSING) return;
        this._state = CLOSING;
        if (this.options.noServer || this.options.server) {
          if (this._server) {
            this._removeListeners();
            this._removeListeners = this._server = null;
          }
          if (this.clients) {
            if (!this.clients.size) {
              process.nextTick(emitClose, this);
            } else {
              this._shouldEmitClose = true;
            }
          } else {
            process.nextTick(emitClose, this);
          }
        } else {
          const server2 = this._server;
          this._removeListeners();
          this._removeListeners = this._server = null;
          server2.close(() => {
            emitClose(this);
          });
        }
      }
      /**
       * See if a given request should be handled by this server instance.
       *
       * @param {http.IncomingMessage} req Request object to inspect
       * @return {Boolean} `true` if the request is valid, else `false`
       * @public
       */
      shouldHandle(req) {
        if (this.options.path) {
          const index = req.url.indexOf("?");
          const pathname = index !== -1 ? req.url.slice(0, index) : req.url;
          if (pathname !== this.options.path) return false;
        }
        return true;
      }
      /**
       * Handle a HTTP Upgrade request.
       *
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @public
       */
      handleUpgrade(req, socket, head, cb) {
        socket.on("error", socketOnError);
        const key = req.headers["sec-websocket-key"];
        const upgrade = req.headers.upgrade;
        const version = req.headers["sec-websocket-version"];
        if (req.method !== "GET") {
          const message = "Invalid HTTP method";
          abortHandshakeOrEmitwsClientError(this, req, socket, 405, message, {
            Allow: "GET"
          });
          return;
        }
        if (upgrade === void 0 || upgrade.toLowerCase() !== "websocket") {
          const message = "Invalid Upgrade header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (key === void 0 || !keyRegex.test(key)) {
          const message = "Missing or invalid Sec-WebSocket-Key header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
          return;
        }
        if (version !== "13" && version !== "8") {
          const message = "Missing or invalid Sec-WebSocket-Version header";
          abortHandshakeOrEmitwsClientError(this, req, socket, 400, message, {
            "Sec-WebSocket-Version": "13, 8"
          });
          return;
        }
        if (!this.shouldHandle(req)) {
          abortHandshake(socket, 400);
          return;
        }
        const secWebSocketProtocol = req.headers["sec-websocket-protocol"];
        let protocols = /* @__PURE__ */ new Set();
        if (secWebSocketProtocol !== void 0) {
          try {
            protocols = subprotocol2.parse(secWebSocketProtocol);
          } catch (err) {
            const message = "Invalid Sec-WebSocket-Protocol header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        const secWebSocketExtensions = req.headers["sec-websocket-extensions"];
        const extensions = {};
        if (this.options.perMessageDeflate && secWebSocketExtensions !== void 0) {
          const perMessageDeflate = new PerMessageDeflate2({
            ...this.options.perMessageDeflate,
            isServer: true,
            maxPayload: this.options.maxPayload
          });
          try {
            const offers = extension2.parse(secWebSocketExtensions);
            if (offers[PerMessageDeflate2.extensionName]) {
              perMessageDeflate.accept(offers[PerMessageDeflate2.extensionName]);
              extensions[PerMessageDeflate2.extensionName] = perMessageDeflate;
            }
          } catch (err) {
            const message = "Invalid or unacceptable Sec-WebSocket-Extensions header";
            abortHandshakeOrEmitwsClientError(this, req, socket, 400, message);
            return;
          }
        }
        if (this.options.verifyClient) {
          const info = {
            origin: req.headers[`${version === "8" ? "sec-websocket-origin" : "origin"}`],
            secure: !!(req.socket.authorized || req.socket.encrypted),
            req
          };
          if (this.options.verifyClient.length === 2) {
            this.options.verifyClient(info, (verified, code, message, headers) => {
              if (!verified) {
                return abortHandshake(socket, code || 401, message, headers);
              }
              this.completeUpgrade(
                extensions,
                key,
                protocols,
                req,
                socket,
                head,
                cb
              );
            });
            return;
          }
          if (!this.options.verifyClient(info)) return abortHandshake(socket, 401);
        }
        this.completeUpgrade(extensions, key, protocols, req, socket, head, cb);
      }
      /**
       * Upgrade the connection to WebSocket.
       *
       * @param {Object} extensions The accepted extensions
       * @param {String} key The value of the `Sec-WebSocket-Key` header
       * @param {Set} protocols The subprotocols
       * @param {http.IncomingMessage} req The request object
       * @param {Duplex} socket The network socket between the server and client
       * @param {Buffer} head The first packet of the upgraded stream
       * @param {Function} cb Callback
       * @throws {Error} If called more than once with the same socket
       * @private
       */
      completeUpgrade(extensions, key, protocols, req, socket, head, cb) {
        if (!socket.readable || !socket.writable) return socket.destroy();
        if (socket[kWebSocket]) {
          throw new Error(
            "server.handleUpgrade() was called more than once with the same socket, possibly due to a misconfiguration"
          );
        }
        if (this._state > RUNNING) return abortHandshake(socket, 503);
        const digest = createHash3("sha1").update(key + GUID).digest("base64");
        const headers = [
          "HTTP/1.1 101 Switching Protocols",
          "Upgrade: websocket",
          "Connection: Upgrade",
          `Sec-WebSocket-Accept: ${digest}`
        ];
        const ws = new this.options.WebSocket(null, void 0, this.options);
        if (protocols.size) {
          const protocol = this.options.handleProtocols ? this.options.handleProtocols(protocols, req) : protocols.values().next().value;
          if (protocol) {
            headers.push(`Sec-WebSocket-Protocol: ${protocol}`);
            ws._protocol = protocol;
          }
        }
        if (extensions[PerMessageDeflate2.extensionName]) {
          const params = extensions[PerMessageDeflate2.extensionName].params;
          const value = extension2.format({
            [PerMessageDeflate2.extensionName]: [params]
          });
          headers.push(`Sec-WebSocket-Extensions: ${value}`);
          ws._extensions = extensions;
        }
        this.emit("headers", headers, req);
        socket.write(headers.concat("\r\n").join("\r\n"));
        socket.removeListener("error", socketOnError);
        ws.setSocket(socket, head, {
          allowSynchronousEvents: this.options.allowSynchronousEvents,
          maxBufferedChunks: this.options.maxBufferedChunks,
          maxFragments: this.options.maxFragments,
          maxPayload: this.options.maxPayload,
          skipUTF8Validation: this.options.skipUTF8Validation
        });
        if (this.clients) {
          this.clients.add(ws);
          ws.on("close", () => {
            this.clients.delete(ws);
            if (this._shouldEmitClose && !this.clients.size) {
              process.nextTick(emitClose, this);
            }
          });
        }
        cb(ws, req);
      }
    };
    module.exports = WebSocketServer2;
    function addListeners(server2, map) {
      for (const event of Object.keys(map)) server2.on(event, map[event]);
      return function removeListeners() {
        for (const event of Object.keys(map)) {
          server2.removeListener(event, map[event]);
        }
      };
    }
    function emitClose(server2) {
      server2._state = CLOSED;
      server2.emit("close");
    }
    function socketOnError() {
      this.destroy();
    }
    function abortHandshake(socket, code, message, headers) {
      message = message || http.STATUS_CODES[code];
      headers = {
        Connection: "close",
        "Content-Type": "text/html",
        "Content-Length": Buffer.byteLength(message),
        ...headers
      };
      socket.once("finish", socket.destroy);
      socket.end(
        `HTTP/1.1 ${code} ${http.STATUS_CODES[code]}\r
` + Object.keys(headers).map((h) => `${h}: ${headers[h]}`).join("\r\n") + "\r\n\r\n" + message
      );
    }
    function abortHandshakeOrEmitwsClientError(server2, req, socket, code, message, headers) {
      if (server2.listenerCount("wsClientError")) {
        const err = new Error(message);
        Error.captureStackTrace(err, abortHandshakeOrEmitwsClientError);
        server2.emit("wsClientError", err, socket, req);
      } else {
        abortHandshake(socket, code, message, headers);
      }
    }
  }
});

// node_modules/react/cjs/react.production.min.js
var require_react_production_min = __commonJS({
  "node_modules/react/cjs/react.production.min.js"(exports) {
    "use strict";
    var l = Symbol.for("react.element");
    var n = Symbol.for("react.portal");
    var p = Symbol.for("react.fragment");
    var q = Symbol.for("react.strict_mode");
    var r = Symbol.for("react.profiler");
    var t = Symbol.for("react.provider");
    var u = Symbol.for("react.context");
    var v = Symbol.for("react.forward_ref");
    var w = Symbol.for("react.suspense");
    var x = Symbol.for("react.memo");
    var y = Symbol.for("react.lazy");
    var z = Symbol.iterator;
    function A(a) {
      if (null === a || "object" !== typeof a) return null;
      a = z && a[z] || a["@@iterator"];
      return "function" === typeof a ? a : null;
    }
    var B = { isMounted: function() {
      return false;
    }, enqueueForceUpdate: function() {
    }, enqueueReplaceState: function() {
    }, enqueueSetState: function() {
    } };
    var C = Object.assign;
    var D = {};
    function E(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    E.prototype.isReactComponent = {};
    E.prototype.setState = function(a, b) {
      if ("object" !== typeof a && "function" !== typeof a && null != a) throw Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
      this.updater.enqueueSetState(this, a, b, "setState");
    };
    E.prototype.forceUpdate = function(a) {
      this.updater.enqueueForceUpdate(this, a, "forceUpdate");
    };
    function F() {
    }
    F.prototype = E.prototype;
    function G(a, b, e) {
      this.props = a;
      this.context = b;
      this.refs = D;
      this.updater = e || B;
    }
    var H = G.prototype = new F();
    H.constructor = G;
    C(H, E.prototype);
    H.isPureReactComponent = true;
    var I = Array.isArray;
    var J = Object.prototype.hasOwnProperty;
    var K = { current: null };
    var L = { key: true, ref: true, __self: true, __source: true };
    function M(a, b, e) {
      var d, c = {}, k = null, h = null;
      if (null != b) for (d in void 0 !== b.ref && (h = b.ref), void 0 !== b.key && (k = "" + b.key), b) J.call(b, d) && !L.hasOwnProperty(d) && (c[d] = b[d]);
      var g2 = arguments.length - 2;
      if (1 === g2) c.children = e;
      else if (1 < g2) {
        for (var f = Array(g2), m = 0; m < g2; m++) f[m] = arguments[m + 2];
        c.children = f;
      }
      if (a && a.defaultProps) for (d in g2 = a.defaultProps, g2) void 0 === c[d] && (c[d] = g2[d]);
      return { $$typeof: l, type: a, key: k, ref: h, props: c, _owner: K.current };
    }
    function N(a, b) {
      return { $$typeof: l, type: a.type, key: b, ref: a.ref, props: a.props, _owner: a._owner };
    }
    function O(a) {
      return "object" === typeof a && null !== a && a.$$typeof === l;
    }
    function escape(a) {
      var b = { "=": "=0", ":": "=2" };
      return "$" + a.replace(/[=:]/g, function(a2) {
        return b[a2];
      });
    }
    var P = /\/+/g;
    function Q(a, b) {
      return "object" === typeof a && null !== a && null != a.key ? escape("" + a.key) : b.toString(36);
    }
    function R(a, b, e, d, c) {
      var k = typeof a;
      if ("undefined" === k || "boolean" === k) a = null;
      var h = false;
      if (null === a) h = true;
      else switch (k) {
        case "string":
        case "number":
          h = true;
          break;
        case "object":
          switch (a.$$typeof) {
            case l:
            case n:
              h = true;
          }
      }
      if (h) return h = a, c = c(h), a = "" === d ? "." + Q(h, 0) : d, I(c) ? (e = "", null != a && (e = a.replace(P, "$&/") + "/"), R(c, b, e, "", function(a2) {
        return a2;
      })) : null != c && (O(c) && (c = N(c, e + (!c.key || h && h.key === c.key ? "" : ("" + c.key).replace(P, "$&/") + "/") + a)), b.push(c)), 1;
      h = 0;
      d = "" === d ? "." : d + ":";
      if (I(a)) for (var g2 = 0; g2 < a.length; g2++) {
        k = a[g2];
        var f = d + Q(k, g2);
        h += R(k, b, e, f, c);
      }
      else if (f = A(a), "function" === typeof f) for (a = f.call(a), g2 = 0; !(k = a.next()).done; ) k = k.value, f = d + Q(k, g2++), h += R(k, b, e, f, c);
      else if ("object" === k) throw b = String(a), Error("Objects are not valid as a React child (found: " + ("[object Object]" === b ? "object with keys {" + Object.keys(a).join(", ") + "}" : b) + "). If you meant to render a collection of children, use an array instead.");
      return h;
    }
    function S(a, b, e) {
      if (null == a) return a;
      var d = [], c = 0;
      R(a, d, "", "", function(a2) {
        return b.call(e, a2, c++);
      });
      return d;
    }
    function T(a) {
      if (-1 === a._status) {
        var b = a._result;
        b = b();
        b.then(function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 1, a._result = b2;
        }, function(b2) {
          if (0 === a._status || -1 === a._status) a._status = 2, a._result = b2;
        });
        -1 === a._status && (a._status = 0, a._result = b);
      }
      if (1 === a._status) return a._result.default;
      throw a._result;
    }
    var U = { current: null };
    var V = { transition: null };
    var W = { ReactCurrentDispatcher: U, ReactCurrentBatchConfig: V, ReactCurrentOwner: K };
    function X() {
      throw Error("act(...) is not supported in production builds of React.");
    }
    exports.Children = { map: S, forEach: function(a, b, e) {
      S(a, function() {
        b.apply(this, arguments);
      }, e);
    }, count: function(a) {
      var b = 0;
      S(a, function() {
        b++;
      });
      return b;
    }, toArray: function(a) {
      return S(a, function(a2) {
        return a2;
      }) || [];
    }, only: function(a) {
      if (!O(a)) throw Error("React.Children.only expected to receive a single React element child.");
      return a;
    } };
    exports.Component = E;
    exports.Fragment = p;
    exports.Profiler = r;
    exports.PureComponent = G;
    exports.StrictMode = q;
    exports.Suspense = w;
    exports.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = W;
    exports.act = X;
    exports.cloneElement = function(a, b, e) {
      if (null === a || void 0 === a) throw Error("React.cloneElement(...): The argument must be a React element, but you passed " + a + ".");
      var d = C({}, a.props), c = a.key, k = a.ref, h = a._owner;
      if (null != b) {
        void 0 !== b.ref && (k = b.ref, h = K.current);
        void 0 !== b.key && (c = "" + b.key);
        if (a.type && a.type.defaultProps) var g2 = a.type.defaultProps;
        for (f in b) J.call(b, f) && !L.hasOwnProperty(f) && (d[f] = void 0 === b[f] && void 0 !== g2 ? g2[f] : b[f]);
      }
      var f = arguments.length - 2;
      if (1 === f) d.children = e;
      else if (1 < f) {
        g2 = Array(f);
        for (var m = 0; m < f; m++) g2[m] = arguments[m + 2];
        d.children = g2;
      }
      return { $$typeof: l, type: a.type, key: c, ref: k, props: d, _owner: h };
    };
    exports.createContext = function(a) {
      a = { $$typeof: u, _currentValue: a, _currentValue2: a, _threadCount: 0, Provider: null, Consumer: null, _defaultValue: null, _globalName: null };
      a.Provider = { $$typeof: t, _context: a };
      return a.Consumer = a;
    };
    exports.createElement = M;
    exports.createFactory = function(a) {
      var b = M.bind(null, a);
      b.type = a;
      return b;
    };
    exports.createRef = function() {
      return { current: null };
    };
    exports.forwardRef = function(a) {
      return { $$typeof: v, render: a };
    };
    exports.isValidElement = O;
    exports.lazy = function(a) {
      return { $$typeof: y, _payload: { _status: -1, _result: a }, _init: T };
    };
    exports.memo = function(a, b) {
      return { $$typeof: x, type: a, compare: void 0 === b ? null : b };
    };
    exports.startTransition = function(a) {
      var b = V.transition;
      V.transition = {};
      try {
        a();
      } finally {
        V.transition = b;
      }
    };
    exports.unstable_act = X;
    exports.useCallback = function(a, b) {
      return U.current.useCallback(a, b);
    };
    exports.useContext = function(a) {
      return U.current.useContext(a);
    };
    exports.useDebugValue = function() {
    };
    exports.useDeferredValue = function(a) {
      return U.current.useDeferredValue(a);
    };
    exports.useEffect = function(a, b) {
      return U.current.useEffect(a, b);
    };
    exports.useId = function() {
      return U.current.useId();
    };
    exports.useImperativeHandle = function(a, b, e) {
      return U.current.useImperativeHandle(a, b, e);
    };
    exports.useInsertionEffect = function(a, b) {
      return U.current.useInsertionEffect(a, b);
    };
    exports.useLayoutEffect = function(a, b) {
      return U.current.useLayoutEffect(a, b);
    };
    exports.useMemo = function(a, b) {
      return U.current.useMemo(a, b);
    };
    exports.useReducer = function(a, b, e) {
      return U.current.useReducer(a, b, e);
    };
    exports.useRef = function(a) {
      return U.current.useRef(a);
    };
    exports.useState = function(a) {
      return U.current.useState(a);
    };
    exports.useSyncExternalStore = function(a, b, e) {
      return U.current.useSyncExternalStore(a, b, e);
    };
    exports.useTransition = function() {
      return U.current.useTransition();
    };
    exports.version = "18.3.1";
  }
});

// node_modules/react/cjs/react.development.js
var require_react_development = __commonJS({
  "node_modules/react/cjs/react.development.js"(exports, module) {
    "use strict";
    if (process.env.NODE_ENV !== "production") {
      (function() {
        "use strict";
        if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ !== "undefined" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart === "function") {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStart(new Error());
        }
        var ReactVersion = "18.3.1";
        var REACT_ELEMENT_TYPE = Symbol.for("react.element");
        var REACT_PORTAL_TYPE = Symbol.for("react.portal");
        var REACT_FRAGMENT_TYPE = Symbol.for("react.fragment");
        var REACT_STRICT_MODE_TYPE = Symbol.for("react.strict_mode");
        var REACT_PROFILER_TYPE = Symbol.for("react.profiler");
        var REACT_PROVIDER_TYPE = Symbol.for("react.provider");
        var REACT_CONTEXT_TYPE = Symbol.for("react.context");
        var REACT_FORWARD_REF_TYPE = Symbol.for("react.forward_ref");
        var REACT_SUSPENSE_TYPE = Symbol.for("react.suspense");
        var REACT_SUSPENSE_LIST_TYPE = Symbol.for("react.suspense_list");
        var REACT_MEMO_TYPE = Symbol.for("react.memo");
        var REACT_LAZY_TYPE = Symbol.for("react.lazy");
        var REACT_OFFSCREEN_TYPE = Symbol.for("react.offscreen");
        var MAYBE_ITERATOR_SYMBOL = Symbol.iterator;
        var FAUX_ITERATOR_SYMBOL = "@@iterator";
        function getIteratorFn(maybeIterable) {
          if (maybeIterable === null || typeof maybeIterable !== "object") {
            return null;
          }
          var maybeIterator = MAYBE_ITERATOR_SYMBOL && maybeIterable[MAYBE_ITERATOR_SYMBOL] || maybeIterable[FAUX_ITERATOR_SYMBOL];
          if (typeof maybeIterator === "function") {
            return maybeIterator;
          }
          return null;
        }
        var ReactCurrentDispatcher = {
          /**
           * @internal
           * @type {ReactComponent}
           */
          current: null
        };
        var ReactCurrentBatchConfig = {
          transition: null
        };
        var ReactCurrentActQueue = {
          current: null,
          // Used to reproduce behavior of `batchedUpdates` in legacy mode.
          isBatchingLegacy: false,
          didScheduleLegacyUpdate: false
        };
        var ReactCurrentOwner = {
          /**
           * @internal
           * @type {ReactComponent}
           */
          current: null
        };
        var ReactDebugCurrentFrame = {};
        var currentExtraStackFrame = null;
        function setExtraStackFrame(stack) {
          {
            currentExtraStackFrame = stack;
          }
        }
        {
          ReactDebugCurrentFrame.setExtraStackFrame = function(stack) {
            {
              currentExtraStackFrame = stack;
            }
          };
          ReactDebugCurrentFrame.getCurrentStack = null;
          ReactDebugCurrentFrame.getStackAddendum = function() {
            var stack = "";
            if (currentExtraStackFrame) {
              stack += currentExtraStackFrame;
            }
            var impl = ReactDebugCurrentFrame.getCurrentStack;
            if (impl) {
              stack += impl() || "";
            }
            return stack;
          };
        }
        var enableScopeAPI = false;
        var enableCacheElement = false;
        var enableTransitionTracing = false;
        var enableLegacyHidden = false;
        var enableDebugTracing = false;
        var ReactSharedInternals = {
          ReactCurrentDispatcher,
          ReactCurrentBatchConfig,
          ReactCurrentOwner
        };
        {
          ReactSharedInternals.ReactDebugCurrentFrame = ReactDebugCurrentFrame;
          ReactSharedInternals.ReactCurrentActQueue = ReactCurrentActQueue;
        }
        function warn(format) {
          {
            {
              for (var _len = arguments.length, args = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
                args[_key - 1] = arguments[_key];
              }
              printWarning("warn", format, args);
            }
          }
        }
        function error(format) {
          {
            {
              for (var _len2 = arguments.length, args = new Array(_len2 > 1 ? _len2 - 1 : 0), _key2 = 1; _key2 < _len2; _key2++) {
                args[_key2 - 1] = arguments[_key2];
              }
              printWarning("error", format, args);
            }
          }
        }
        function printWarning(level, format, args) {
          {
            var ReactDebugCurrentFrame2 = ReactSharedInternals.ReactDebugCurrentFrame;
            var stack = ReactDebugCurrentFrame2.getStackAddendum();
            if (stack !== "") {
              format += "%s";
              args = args.concat([stack]);
            }
            var argsWithFormat = args.map(function(item) {
              return String(item);
            });
            argsWithFormat.unshift("Warning: " + format);
            Function.prototype.apply.call(console[level], console, argsWithFormat);
          }
        }
        var didWarnStateUpdateForUnmountedComponent = {};
        function warnNoop(publicInstance, callerName) {
          {
            var _constructor = publicInstance.constructor;
            var componentName = _constructor && (_constructor.displayName || _constructor.name) || "ReactClass";
            var warningKey = componentName + "." + callerName;
            if (didWarnStateUpdateForUnmountedComponent[warningKey]) {
              return;
            }
            error("Can't call %s on a component that is not yet mounted. This is a no-op, but it might indicate a bug in your application. Instead, assign to `this.state` directly or define a `state = {};` class property with the desired state in the %s component.", callerName, componentName);
            didWarnStateUpdateForUnmountedComponent[warningKey] = true;
          }
        }
        var ReactNoopUpdateQueue = {
          /**
           * Checks whether or not this composite component is mounted.
           * @param {ReactClass} publicInstance The instance we want to test.
           * @return {boolean} True if mounted, false otherwise.
           * @protected
           * @final
           */
          isMounted: function(publicInstance) {
            return false;
          },
          /**
           * Forces an update. This should only be invoked when it is known with
           * certainty that we are **not** in a DOM transaction.
           *
           * You may want to call this when you know that some deeper aspect of the
           * component's state has changed but `setState` was not called.
           *
           * This will not invoke `shouldComponentUpdate`, but it will invoke
           * `componentWillUpdate` and `componentDidUpdate`.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {?function} callback Called after component is updated.
           * @param {?string} callerName name of the calling function in the public API.
           * @internal
           */
          enqueueForceUpdate: function(publicInstance, callback, callerName) {
            warnNoop(publicInstance, "forceUpdate");
          },
          /**
           * Replaces all of the state. Always use this or `setState` to mutate state.
           * You should treat `this.state` as immutable.
           *
           * There is no guarantee that `this.state` will be immediately updated, so
           * accessing `this.state` after calling this method may return the old value.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {object} completeState Next state.
           * @param {?function} callback Called after component is updated.
           * @param {?string} callerName name of the calling function in the public API.
           * @internal
           */
          enqueueReplaceState: function(publicInstance, completeState, callback, callerName) {
            warnNoop(publicInstance, "replaceState");
          },
          /**
           * Sets a subset of the state. This only exists because _pendingState is
           * internal. This provides a merging strategy that is not available to deep
           * properties which is confusing. TODO: Expose pendingState or don't use it
           * during the merge.
           *
           * @param {ReactClass} publicInstance The instance that should rerender.
           * @param {object} partialState Next partial state to be merged with state.
           * @param {?function} callback Called after component is updated.
           * @param {?string} Name of the calling function in the public API.
           * @internal
           */
          enqueueSetState: function(publicInstance, partialState, callback, callerName) {
            warnNoop(publicInstance, "setState");
          }
        };
        var assign = Object.assign;
        var emptyObject = {};
        {
          Object.freeze(emptyObject);
        }
        function Component(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        Component.prototype.isReactComponent = {};
        Component.prototype.setState = function(partialState, callback) {
          if (typeof partialState !== "object" && typeof partialState !== "function" && partialState != null) {
            throw new Error("setState(...): takes an object of state variables to update or a function which returns an object of state variables.");
          }
          this.updater.enqueueSetState(this, partialState, callback, "setState");
        };
        Component.prototype.forceUpdate = function(callback) {
          this.updater.enqueueForceUpdate(this, callback, "forceUpdate");
        };
        {
          var deprecatedAPIs = {
            isMounted: ["isMounted", "Instead, make sure to clean up subscriptions and pending requests in componentWillUnmount to prevent memory leaks."],
            replaceState: ["replaceState", "Refactor your code to use setState instead (see https://github.com/facebook/react/issues/3236)."]
          };
          var defineDeprecationWarning = function(methodName, info) {
            Object.defineProperty(Component.prototype, methodName, {
              get: function() {
                warn("%s(...) is deprecated in plain JavaScript React classes. %s", info[0], info[1]);
                return void 0;
              }
            });
          };
          for (var fnName in deprecatedAPIs) {
            if (deprecatedAPIs.hasOwnProperty(fnName)) {
              defineDeprecationWarning(fnName, deprecatedAPIs[fnName]);
            }
          }
        }
        function ComponentDummy() {
        }
        ComponentDummy.prototype = Component.prototype;
        function PureComponent(props, context, updater) {
          this.props = props;
          this.context = context;
          this.refs = emptyObject;
          this.updater = updater || ReactNoopUpdateQueue;
        }
        var pureComponentPrototype = PureComponent.prototype = new ComponentDummy();
        pureComponentPrototype.constructor = PureComponent;
        assign(pureComponentPrototype, Component.prototype);
        pureComponentPrototype.isPureReactComponent = true;
        function createRef() {
          var refObject = {
            current: null
          };
          {
            Object.seal(refObject);
          }
          return refObject;
        }
        var isArrayImpl = Array.isArray;
        function isArray(a) {
          return isArrayImpl(a);
        }
        function typeName(value) {
          {
            var hasToStringTag = typeof Symbol === "function" && Symbol.toStringTag;
            var type = hasToStringTag && value[Symbol.toStringTag] || value.constructor.name || "Object";
            return type;
          }
        }
        function willCoercionThrow(value) {
          {
            try {
              testStringCoercion(value);
              return false;
            } catch (e) {
              return true;
            }
          }
        }
        function testStringCoercion(value) {
          return "" + value;
        }
        function checkKeyStringCoercion(value) {
          {
            if (willCoercionThrow(value)) {
              error("The provided key is an unsupported type %s. This value must be coerced to a string before before using it here.", typeName(value));
              return testStringCoercion(value);
            }
          }
        }
        function getWrappedName(outerType, innerType, wrapperName) {
          var displayName = outerType.displayName;
          if (displayName) {
            return displayName;
          }
          var functionName = innerType.displayName || innerType.name || "";
          return functionName !== "" ? wrapperName + "(" + functionName + ")" : wrapperName;
        }
        function getContextName(type) {
          return type.displayName || "Context";
        }
        function getComponentNameFromType(type) {
          if (type == null) {
            return null;
          }
          {
            if (typeof type.tag === "number") {
              error("Received an unexpected object in getComponentNameFromType(). This is likely a bug in React. Please file an issue.");
            }
          }
          if (typeof type === "function") {
            return type.displayName || type.name || null;
          }
          if (typeof type === "string") {
            return type;
          }
          switch (type) {
            case REACT_FRAGMENT_TYPE:
              return "Fragment";
            case REACT_PORTAL_TYPE:
              return "Portal";
            case REACT_PROFILER_TYPE:
              return "Profiler";
            case REACT_STRICT_MODE_TYPE:
              return "StrictMode";
            case REACT_SUSPENSE_TYPE:
              return "Suspense";
            case REACT_SUSPENSE_LIST_TYPE:
              return "SuspenseList";
          }
          if (typeof type === "object") {
            switch (type.$$typeof) {
              case REACT_CONTEXT_TYPE:
                var context = type;
                return getContextName(context) + ".Consumer";
              case REACT_PROVIDER_TYPE:
                var provider = type;
                return getContextName(provider._context) + ".Provider";
              case REACT_FORWARD_REF_TYPE:
                return getWrappedName(type, type.render, "ForwardRef");
              case REACT_MEMO_TYPE:
                var outerName = type.displayName || null;
                if (outerName !== null) {
                  return outerName;
                }
                return getComponentNameFromType(type.type) || "Memo";
              case REACT_LAZY_TYPE: {
                var lazyComponent = type;
                var payload = lazyComponent._payload;
                var init = lazyComponent._init;
                try {
                  return getComponentNameFromType(init(payload));
                } catch (x) {
                  return null;
                }
              }
            }
          }
          return null;
        }
        var hasOwnProperty = Object.prototype.hasOwnProperty;
        var RESERVED_PROPS = {
          key: true,
          ref: true,
          __self: true,
          __source: true
        };
        var specialPropKeyWarningShown, specialPropRefWarningShown, didWarnAboutStringRefs;
        {
          didWarnAboutStringRefs = {};
        }
        function hasValidRef(config) {
          {
            if (hasOwnProperty.call(config, "ref")) {
              var getter = Object.getOwnPropertyDescriptor(config, "ref").get;
              if (getter && getter.isReactWarning) {
                return false;
              }
            }
          }
          return config.ref !== void 0;
        }
        function hasValidKey(config) {
          {
            if (hasOwnProperty.call(config, "key")) {
              var getter = Object.getOwnPropertyDescriptor(config, "key").get;
              if (getter && getter.isReactWarning) {
                return false;
              }
            }
          }
          return config.key !== void 0;
        }
        function defineKeyPropWarningGetter(props, displayName) {
          var warnAboutAccessingKey = function() {
            {
              if (!specialPropKeyWarningShown) {
                specialPropKeyWarningShown = true;
                error("%s: `key` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://reactjs.org/link/special-props)", displayName);
              }
            }
          };
          warnAboutAccessingKey.isReactWarning = true;
          Object.defineProperty(props, "key", {
            get: warnAboutAccessingKey,
            configurable: true
          });
        }
        function defineRefPropWarningGetter(props, displayName) {
          var warnAboutAccessingRef = function() {
            {
              if (!specialPropRefWarningShown) {
                specialPropRefWarningShown = true;
                error("%s: `ref` is not a prop. Trying to access it will result in `undefined` being returned. If you need to access the same value within the child component, you should pass it as a different prop. (https://reactjs.org/link/special-props)", displayName);
              }
            }
          };
          warnAboutAccessingRef.isReactWarning = true;
          Object.defineProperty(props, "ref", {
            get: warnAboutAccessingRef,
            configurable: true
          });
        }
        function warnIfStringRefCannotBeAutoConverted(config) {
          {
            if (typeof config.ref === "string" && ReactCurrentOwner.current && config.__self && ReactCurrentOwner.current.stateNode !== config.__self) {
              var componentName = getComponentNameFromType(ReactCurrentOwner.current.type);
              if (!didWarnAboutStringRefs[componentName]) {
                error('Component "%s" contains the string ref "%s". Support for string refs will be removed in a future major release. This case cannot be automatically converted to an arrow function. We ask you to manually fix this case by using useRef() or createRef() instead. Learn more about using refs safely here: https://reactjs.org/link/strict-mode-string-ref', componentName, config.ref);
                didWarnAboutStringRefs[componentName] = true;
              }
            }
          }
        }
        var ReactElement = function(type, key, ref, self, source, owner, props) {
          var element = {
            // This tag allows us to uniquely identify this as a React Element
            $$typeof: REACT_ELEMENT_TYPE,
            // Built-in properties that belong on the element
            type,
            key,
            ref,
            props,
            // Record the component responsible for creating this element.
            _owner: owner
          };
          {
            element._store = {};
            Object.defineProperty(element._store, "validated", {
              configurable: false,
              enumerable: false,
              writable: true,
              value: false
            });
            Object.defineProperty(element, "_self", {
              configurable: false,
              enumerable: false,
              writable: false,
              value: self
            });
            Object.defineProperty(element, "_source", {
              configurable: false,
              enumerable: false,
              writable: false,
              value: source
            });
            if (Object.freeze) {
              Object.freeze(element.props);
              Object.freeze(element);
            }
          }
          return element;
        };
        function createElement(type, config, children) {
          var propName;
          var props = {};
          var key = null;
          var ref = null;
          var self = null;
          var source = null;
          if (config != null) {
            if (hasValidRef(config)) {
              ref = config.ref;
              {
                warnIfStringRefCannotBeAutoConverted(config);
              }
            }
            if (hasValidKey(config)) {
              {
                checkKeyStringCoercion(config.key);
              }
              key = "" + config.key;
            }
            self = config.__self === void 0 ? null : config.__self;
            source = config.__source === void 0 ? null : config.__source;
            for (propName in config) {
              if (hasOwnProperty.call(config, propName) && !RESERVED_PROPS.hasOwnProperty(propName)) {
                props[propName] = config[propName];
              }
            }
          }
          var childrenLength = arguments.length - 2;
          if (childrenLength === 1) {
            props.children = children;
          } else if (childrenLength > 1) {
            var childArray = Array(childrenLength);
            for (var i = 0; i < childrenLength; i++) {
              childArray[i] = arguments[i + 2];
            }
            {
              if (Object.freeze) {
                Object.freeze(childArray);
              }
            }
            props.children = childArray;
          }
          if (type && type.defaultProps) {
            var defaultProps = type.defaultProps;
            for (propName in defaultProps) {
              if (props[propName] === void 0) {
                props[propName] = defaultProps[propName];
              }
            }
          }
          {
            if (key || ref) {
              var displayName = typeof type === "function" ? type.displayName || type.name || "Unknown" : type;
              if (key) {
                defineKeyPropWarningGetter(props, displayName);
              }
              if (ref) {
                defineRefPropWarningGetter(props, displayName);
              }
            }
          }
          return ReactElement(type, key, ref, self, source, ReactCurrentOwner.current, props);
        }
        function cloneAndReplaceKey(oldElement, newKey) {
          var newElement = ReactElement(oldElement.type, newKey, oldElement.ref, oldElement._self, oldElement._source, oldElement._owner, oldElement.props);
          return newElement;
        }
        function cloneElement(element, config, children) {
          if (element === null || element === void 0) {
            throw new Error("React.cloneElement(...): The argument must be a React element, but you passed " + element + ".");
          }
          var propName;
          var props = assign({}, element.props);
          var key = element.key;
          var ref = element.ref;
          var self = element._self;
          var source = element._source;
          var owner = element._owner;
          if (config != null) {
            if (hasValidRef(config)) {
              ref = config.ref;
              owner = ReactCurrentOwner.current;
            }
            if (hasValidKey(config)) {
              {
                checkKeyStringCoercion(config.key);
              }
              key = "" + config.key;
            }
            var defaultProps;
            if (element.type && element.type.defaultProps) {
              defaultProps = element.type.defaultProps;
            }
            for (propName in config) {
              if (hasOwnProperty.call(config, propName) && !RESERVED_PROPS.hasOwnProperty(propName)) {
                if (config[propName] === void 0 && defaultProps !== void 0) {
                  props[propName] = defaultProps[propName];
                } else {
                  props[propName] = config[propName];
                }
              }
            }
          }
          var childrenLength = arguments.length - 2;
          if (childrenLength === 1) {
            props.children = children;
          } else if (childrenLength > 1) {
            var childArray = Array(childrenLength);
            for (var i = 0; i < childrenLength; i++) {
              childArray[i] = arguments[i + 2];
            }
            props.children = childArray;
          }
          return ReactElement(element.type, key, ref, self, source, owner, props);
        }
        function isValidElement(object) {
          return typeof object === "object" && object !== null && object.$$typeof === REACT_ELEMENT_TYPE;
        }
        var SEPARATOR = ".";
        var SUBSEPARATOR = ":";
        function escape(key) {
          var escapeRegex = /[=:]/g;
          var escaperLookup = {
            "=": "=0",
            ":": "=2"
          };
          var escapedString = key.replace(escapeRegex, function(match) {
            return escaperLookup[match];
          });
          return "$" + escapedString;
        }
        var didWarnAboutMaps = false;
        var userProvidedKeyEscapeRegex = /\/+/g;
        function escapeUserProvidedKey(text) {
          return text.replace(userProvidedKeyEscapeRegex, "$&/");
        }
        function getElementKey(element, index) {
          if (typeof element === "object" && element !== null && element.key != null) {
            {
              checkKeyStringCoercion(element.key);
            }
            return escape("" + element.key);
          }
          return index.toString(36);
        }
        function mapIntoArray(children, array, escapedPrefix, nameSoFar, callback) {
          var type = typeof children;
          if (type === "undefined" || type === "boolean") {
            children = null;
          }
          var invokeCallback = false;
          if (children === null) {
            invokeCallback = true;
          } else {
            switch (type) {
              case "string":
              case "number":
                invokeCallback = true;
                break;
              case "object":
                switch (children.$$typeof) {
                  case REACT_ELEMENT_TYPE:
                  case REACT_PORTAL_TYPE:
                    invokeCallback = true;
                }
            }
          }
          if (invokeCallback) {
            var _child = children;
            var mappedChild = callback(_child);
            var childKey = nameSoFar === "" ? SEPARATOR + getElementKey(_child, 0) : nameSoFar;
            if (isArray(mappedChild)) {
              var escapedChildKey = "";
              if (childKey != null) {
                escapedChildKey = escapeUserProvidedKey(childKey) + "/";
              }
              mapIntoArray(mappedChild, array, escapedChildKey, "", function(c) {
                return c;
              });
            } else if (mappedChild != null) {
              if (isValidElement(mappedChild)) {
                {
                  if (mappedChild.key && (!_child || _child.key !== mappedChild.key)) {
                    checkKeyStringCoercion(mappedChild.key);
                  }
                }
                mappedChild = cloneAndReplaceKey(
                  mappedChild,
                  // Keep both the (mapped) and old keys if they differ, just as
                  // traverseAllChildren used to do for objects as children
                  escapedPrefix + // $FlowFixMe Flow incorrectly thinks React.Portal doesn't have a key
                  (mappedChild.key && (!_child || _child.key !== mappedChild.key) ? (
                    // $FlowFixMe Flow incorrectly thinks existing element's key can be a number
                    // eslint-disable-next-line react-internal/safe-string-coercion
                    escapeUserProvidedKey("" + mappedChild.key) + "/"
                  ) : "") + childKey
                );
              }
              array.push(mappedChild);
            }
            return 1;
          }
          var child;
          var nextName;
          var subtreeCount = 0;
          var nextNamePrefix = nameSoFar === "" ? SEPARATOR : nameSoFar + SUBSEPARATOR;
          if (isArray(children)) {
            for (var i = 0; i < children.length; i++) {
              child = children[i];
              nextName = nextNamePrefix + getElementKey(child, i);
              subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
            }
          } else {
            var iteratorFn = getIteratorFn(children);
            if (typeof iteratorFn === "function") {
              var iterableChildren = children;
              {
                if (iteratorFn === iterableChildren.entries) {
                  if (!didWarnAboutMaps) {
                    warn("Using Maps as children is not supported. Use an array of keyed ReactElements instead.");
                  }
                  didWarnAboutMaps = true;
                }
              }
              var iterator = iteratorFn.call(iterableChildren);
              var step;
              var ii = 0;
              while (!(step = iterator.next()).done) {
                child = step.value;
                nextName = nextNamePrefix + getElementKey(child, ii++);
                subtreeCount += mapIntoArray(child, array, escapedPrefix, nextName, callback);
              }
            } else if (type === "object") {
              var childrenString = String(children);
              throw new Error("Objects are not valid as a React child (found: " + (childrenString === "[object Object]" ? "object with keys {" + Object.keys(children).join(", ") + "}" : childrenString) + "). If you meant to render a collection of children, use an array instead.");
            }
          }
          return subtreeCount;
        }
        function mapChildren(children, func, context) {
          if (children == null) {
            return children;
          }
          var result = [];
          var count = 0;
          mapIntoArray(children, result, "", "", function(child) {
            return func.call(context, child, count++);
          });
          return result;
        }
        function countChildren(children) {
          var n = 0;
          mapChildren(children, function() {
            n++;
          });
          return n;
        }
        function forEachChildren(children, forEachFunc, forEachContext) {
          mapChildren(children, function() {
            forEachFunc.apply(this, arguments);
          }, forEachContext);
        }
        function toArray(children) {
          return mapChildren(children, function(child) {
            return child;
          }) || [];
        }
        function onlyChild(children) {
          if (!isValidElement(children)) {
            throw new Error("React.Children.only expected to receive a single React element child.");
          }
          return children;
        }
        function createContext(defaultValue) {
          var context = {
            $$typeof: REACT_CONTEXT_TYPE,
            // As a workaround to support multiple concurrent renderers, we categorize
            // some renderers as primary and others as secondary. We only expect
            // there to be two concurrent renderers at most: React Native (primary) and
            // Fabric (secondary); React DOM (primary) and React ART (secondary).
            // Secondary renderers store their context values on separate fields.
            _currentValue: defaultValue,
            _currentValue2: defaultValue,
            // Used to track how many concurrent renderers this context currently
            // supports within in a single renderer. Such as parallel server rendering.
            _threadCount: 0,
            // These are circular
            Provider: null,
            Consumer: null,
            // Add these to use same hidden class in VM as ServerContext
            _defaultValue: null,
            _globalName: null
          };
          context.Provider = {
            $$typeof: REACT_PROVIDER_TYPE,
            _context: context
          };
          var hasWarnedAboutUsingNestedContextConsumers = false;
          var hasWarnedAboutUsingConsumerProvider = false;
          var hasWarnedAboutDisplayNameOnConsumer = false;
          {
            var Consumer = {
              $$typeof: REACT_CONTEXT_TYPE,
              _context: context
            };
            Object.defineProperties(Consumer, {
              Provider: {
                get: function() {
                  if (!hasWarnedAboutUsingConsumerProvider) {
                    hasWarnedAboutUsingConsumerProvider = true;
                    error("Rendering <Context.Consumer.Provider> is not supported and will be removed in a future major release. Did you mean to render <Context.Provider> instead?");
                  }
                  return context.Provider;
                },
                set: function(_Provider) {
                  context.Provider = _Provider;
                }
              },
              _currentValue: {
                get: function() {
                  return context._currentValue;
                },
                set: function(_currentValue) {
                  context._currentValue = _currentValue;
                }
              },
              _currentValue2: {
                get: function() {
                  return context._currentValue2;
                },
                set: function(_currentValue2) {
                  context._currentValue2 = _currentValue2;
                }
              },
              _threadCount: {
                get: function() {
                  return context._threadCount;
                },
                set: function(_threadCount) {
                  context._threadCount = _threadCount;
                }
              },
              Consumer: {
                get: function() {
                  if (!hasWarnedAboutUsingNestedContextConsumers) {
                    hasWarnedAboutUsingNestedContextConsumers = true;
                    error("Rendering <Context.Consumer.Consumer> is not supported and will be removed in a future major release. Did you mean to render <Context.Consumer> instead?");
                  }
                  return context.Consumer;
                }
              },
              displayName: {
                get: function() {
                  return context.displayName;
                },
                set: function(displayName) {
                  if (!hasWarnedAboutDisplayNameOnConsumer) {
                    warn("Setting `displayName` on Context.Consumer has no effect. You should set it directly on the context with Context.displayName = '%s'.", displayName);
                    hasWarnedAboutDisplayNameOnConsumer = true;
                  }
                }
              }
            });
            context.Consumer = Consumer;
          }
          {
            context._currentRenderer = null;
            context._currentRenderer2 = null;
          }
          return context;
        }
        var Uninitialized = -1;
        var Pending = 0;
        var Resolved = 1;
        var Rejected = 2;
        function lazyInitializer(payload) {
          if (payload._status === Uninitialized) {
            var ctor = payload._result;
            var thenable = ctor();
            thenable.then(function(moduleObject2) {
              if (payload._status === Pending || payload._status === Uninitialized) {
                var resolved = payload;
                resolved._status = Resolved;
                resolved._result = moduleObject2;
              }
            }, function(error2) {
              if (payload._status === Pending || payload._status === Uninitialized) {
                var rejected = payload;
                rejected._status = Rejected;
                rejected._result = error2;
              }
            });
            if (payload._status === Uninitialized) {
              var pending = payload;
              pending._status = Pending;
              pending._result = thenable;
            }
          }
          if (payload._status === Resolved) {
            var moduleObject = payload._result;
            {
              if (moduleObject === void 0) {
                error("lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))\n\nDid you accidentally put curly braces around the import?", moduleObject);
              }
            }
            {
              if (!("default" in moduleObject)) {
                error("lazy: Expected the result of a dynamic import() call. Instead received: %s\n\nYour code should look like: \n  const MyComponent = lazy(() => import('./MyComponent'))", moduleObject);
              }
            }
            return moduleObject.default;
          } else {
            throw payload._result;
          }
        }
        function lazy(ctor) {
          var payload = {
            // We use these fields to store the result.
            _status: Uninitialized,
            _result: ctor
          };
          var lazyType = {
            $$typeof: REACT_LAZY_TYPE,
            _payload: payload,
            _init: lazyInitializer
          };
          {
            var defaultProps;
            var propTypes;
            Object.defineProperties(lazyType, {
              defaultProps: {
                configurable: true,
                get: function() {
                  return defaultProps;
                },
                set: function(newDefaultProps) {
                  error("React.lazy(...): It is not supported to assign `defaultProps` to a lazy component import. Either specify them where the component is defined, or create a wrapping component around it.");
                  defaultProps = newDefaultProps;
                  Object.defineProperty(lazyType, "defaultProps", {
                    enumerable: true
                  });
                }
              },
              propTypes: {
                configurable: true,
                get: function() {
                  return propTypes;
                },
                set: function(newPropTypes) {
                  error("React.lazy(...): It is not supported to assign `propTypes` to a lazy component import. Either specify them where the component is defined, or create a wrapping component around it.");
                  propTypes = newPropTypes;
                  Object.defineProperty(lazyType, "propTypes", {
                    enumerable: true
                  });
                }
              }
            });
          }
          return lazyType;
        }
        function forwardRef(render) {
          {
            if (render != null && render.$$typeof === REACT_MEMO_TYPE) {
              error("forwardRef requires a render function but received a `memo` component. Instead of forwardRef(memo(...)), use memo(forwardRef(...)).");
            } else if (typeof render !== "function") {
              error("forwardRef requires a render function but was given %s.", render === null ? "null" : typeof render);
            } else {
              if (render.length !== 0 && render.length !== 2) {
                error("forwardRef render functions accept exactly two parameters: props and ref. %s", render.length === 1 ? "Did you forget to use the ref parameter?" : "Any additional parameter will be undefined.");
              }
            }
            if (render != null) {
              if (render.defaultProps != null || render.propTypes != null) {
                error("forwardRef render functions do not support propTypes or defaultProps. Did you accidentally pass a React component?");
              }
            }
          }
          var elementType = {
            $$typeof: REACT_FORWARD_REF_TYPE,
            render
          };
          {
            var ownName;
            Object.defineProperty(elementType, "displayName", {
              enumerable: false,
              configurable: true,
              get: function() {
                return ownName;
              },
              set: function(name) {
                ownName = name;
                if (!render.name && !render.displayName) {
                  render.displayName = name;
                }
              }
            });
          }
          return elementType;
        }
        var REACT_MODULE_REFERENCE;
        {
          REACT_MODULE_REFERENCE = Symbol.for("react.module.reference");
        }
        function isValidElementType(type) {
          if (typeof type === "string" || typeof type === "function") {
            return true;
          }
          if (type === REACT_FRAGMENT_TYPE || type === REACT_PROFILER_TYPE || enableDebugTracing || type === REACT_STRICT_MODE_TYPE || type === REACT_SUSPENSE_TYPE || type === REACT_SUSPENSE_LIST_TYPE || enableLegacyHidden || type === REACT_OFFSCREEN_TYPE || enableScopeAPI || enableCacheElement || enableTransitionTracing) {
            return true;
          }
          if (typeof type === "object" && type !== null) {
            if (type.$$typeof === REACT_LAZY_TYPE || type.$$typeof === REACT_MEMO_TYPE || type.$$typeof === REACT_PROVIDER_TYPE || type.$$typeof === REACT_CONTEXT_TYPE || type.$$typeof === REACT_FORWARD_REF_TYPE || // This needs to include all possible module reference object
            // types supported by any Flight configuration anywhere since
            // we don't know which Flight build this will end up being used
            // with.
            type.$$typeof === REACT_MODULE_REFERENCE || type.getModuleId !== void 0) {
              return true;
            }
          }
          return false;
        }
        function memo(type, compare) {
          {
            if (!isValidElementType(type)) {
              error("memo: The first argument must be a component. Instead received: %s", type === null ? "null" : typeof type);
            }
          }
          var elementType = {
            $$typeof: REACT_MEMO_TYPE,
            type,
            compare: compare === void 0 ? null : compare
          };
          {
            var ownName;
            Object.defineProperty(elementType, "displayName", {
              enumerable: false,
              configurable: true,
              get: function() {
                return ownName;
              },
              set: function(name) {
                ownName = name;
                if (!type.name && !type.displayName) {
                  type.displayName = name;
                }
              }
            });
          }
          return elementType;
        }
        function resolveDispatcher() {
          var dispatcher = ReactCurrentDispatcher.current;
          {
            if (dispatcher === null) {
              error("Invalid hook call. Hooks can only be called inside of the body of a function component. This could happen for one of the following reasons:\n1. You might have mismatching versions of React and the renderer (such as React DOM)\n2. You might be breaking the Rules of Hooks\n3. You might have more than one copy of React in the same app\nSee https://reactjs.org/link/invalid-hook-call for tips about how to debug and fix this problem.");
            }
          }
          return dispatcher;
        }
        function useContext(Context) {
          var dispatcher = resolveDispatcher();
          {
            if (Context._context !== void 0) {
              var realContext = Context._context;
              if (realContext.Consumer === Context) {
                error("Calling useContext(Context.Consumer) is not supported, may cause bugs, and will be removed in a future major release. Did you mean to call useContext(Context) instead?");
              } else if (realContext.Provider === Context) {
                error("Calling useContext(Context.Provider) is not supported. Did you mean to call useContext(Context) instead?");
              }
            }
          }
          return dispatcher.useContext(Context);
        }
        function useState2(initialState) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useState(initialState);
        }
        function useReducer(reducer, initialArg, init) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useReducer(reducer, initialArg, init);
        }
        function useRef(initialValue) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useRef(initialValue);
        }
        function useEffect2(create, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useEffect(create, deps);
        }
        function useInsertionEffect(create, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useInsertionEffect(create, deps);
        }
        function useLayoutEffect(create, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useLayoutEffect(create, deps);
        }
        function useCallback2(callback, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useCallback(callback, deps);
        }
        function useMemo(create, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useMemo(create, deps);
        }
        function useImperativeHandle(ref, create, deps) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useImperativeHandle(ref, create, deps);
        }
        function useDebugValue(value, formatterFn) {
          {
            var dispatcher = resolveDispatcher();
            return dispatcher.useDebugValue(value, formatterFn);
          }
        }
        function useTransition() {
          var dispatcher = resolveDispatcher();
          return dispatcher.useTransition();
        }
        function useDeferredValue(value) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useDeferredValue(value);
        }
        function useId() {
          var dispatcher = resolveDispatcher();
          return dispatcher.useId();
        }
        function useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot) {
          var dispatcher = resolveDispatcher();
          return dispatcher.useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
        }
        var disabledDepth = 0;
        var prevLog;
        var prevInfo;
        var prevWarn;
        var prevError;
        var prevGroup;
        var prevGroupCollapsed;
        var prevGroupEnd;
        function disabledLog() {
        }
        disabledLog.__reactDisabledLog = true;
        function disableLogs() {
          {
            if (disabledDepth === 0) {
              prevLog = console.log;
              prevInfo = console.info;
              prevWarn = console.warn;
              prevError = console.error;
              prevGroup = console.group;
              prevGroupCollapsed = console.groupCollapsed;
              prevGroupEnd = console.groupEnd;
              var props = {
                configurable: true,
                enumerable: true,
                value: disabledLog,
                writable: true
              };
              Object.defineProperties(console, {
                info: props,
                log: props,
                warn: props,
                error: props,
                group: props,
                groupCollapsed: props,
                groupEnd: props
              });
            }
            disabledDepth++;
          }
        }
        function reenableLogs() {
          {
            disabledDepth--;
            if (disabledDepth === 0) {
              var props = {
                configurable: true,
                enumerable: true,
                writable: true
              };
              Object.defineProperties(console, {
                log: assign({}, props, {
                  value: prevLog
                }),
                info: assign({}, props, {
                  value: prevInfo
                }),
                warn: assign({}, props, {
                  value: prevWarn
                }),
                error: assign({}, props, {
                  value: prevError
                }),
                group: assign({}, props, {
                  value: prevGroup
                }),
                groupCollapsed: assign({}, props, {
                  value: prevGroupCollapsed
                }),
                groupEnd: assign({}, props, {
                  value: prevGroupEnd
                })
              });
            }
            if (disabledDepth < 0) {
              error("disabledDepth fell below zero. This is a bug in React. Please file an issue.");
            }
          }
        }
        var ReactCurrentDispatcher$1 = ReactSharedInternals.ReactCurrentDispatcher;
        var prefix;
        function describeBuiltInComponentFrame(name, source, ownerFn) {
          {
            if (prefix === void 0) {
              try {
                throw Error();
              } catch (x) {
                var match = x.stack.trim().match(/\n( *(at )?)/);
                prefix = match && match[1] || "";
              }
            }
            return "\n" + prefix + name;
          }
        }
        var reentry = false;
        var componentFrameCache;
        {
          var PossiblyWeakMap = typeof WeakMap === "function" ? WeakMap : Map;
          componentFrameCache = new PossiblyWeakMap();
        }
        function describeNativeComponentFrame(fn, construct) {
          if (!fn || reentry) {
            return "";
          }
          {
            var frame = componentFrameCache.get(fn);
            if (frame !== void 0) {
              return frame;
            }
          }
          var control;
          reentry = true;
          var previousPrepareStackTrace = Error.prepareStackTrace;
          Error.prepareStackTrace = void 0;
          var previousDispatcher;
          {
            previousDispatcher = ReactCurrentDispatcher$1.current;
            ReactCurrentDispatcher$1.current = null;
            disableLogs();
          }
          try {
            if (construct) {
              var Fake = function() {
                throw Error();
              };
              Object.defineProperty(Fake.prototype, "props", {
                set: function() {
                  throw Error();
                }
              });
              if (typeof Reflect === "object" && Reflect.construct) {
                try {
                  Reflect.construct(Fake, []);
                } catch (x) {
                  control = x;
                }
                Reflect.construct(fn, [], Fake);
              } else {
                try {
                  Fake.call();
                } catch (x) {
                  control = x;
                }
                fn.call(Fake.prototype);
              }
            } else {
              try {
                throw Error();
              } catch (x) {
                control = x;
              }
              fn();
            }
          } catch (sample) {
            if (sample && control && typeof sample.stack === "string") {
              var sampleLines = sample.stack.split("\n");
              var controlLines = control.stack.split("\n");
              var s = sampleLines.length - 1;
              var c = controlLines.length - 1;
              while (s >= 1 && c >= 0 && sampleLines[s] !== controlLines[c]) {
                c--;
              }
              for (; s >= 1 && c >= 0; s--, c--) {
                if (sampleLines[s] !== controlLines[c]) {
                  if (s !== 1 || c !== 1) {
                    do {
                      s--;
                      c--;
                      if (c < 0 || sampleLines[s] !== controlLines[c]) {
                        var _frame = "\n" + sampleLines[s].replace(" at new ", " at ");
                        if (fn.displayName && _frame.includes("<anonymous>")) {
                          _frame = _frame.replace("<anonymous>", fn.displayName);
                        }
                        {
                          if (typeof fn === "function") {
                            componentFrameCache.set(fn, _frame);
                          }
                        }
                        return _frame;
                      }
                    } while (s >= 1 && c >= 0);
                  }
                  break;
                }
              }
            }
          } finally {
            reentry = false;
            {
              ReactCurrentDispatcher$1.current = previousDispatcher;
              reenableLogs();
            }
            Error.prepareStackTrace = previousPrepareStackTrace;
          }
          var name = fn ? fn.displayName || fn.name : "";
          var syntheticFrame = name ? describeBuiltInComponentFrame(name) : "";
          {
            if (typeof fn === "function") {
              componentFrameCache.set(fn, syntheticFrame);
            }
          }
          return syntheticFrame;
        }
        function describeFunctionComponentFrame(fn, source, ownerFn) {
          {
            return describeNativeComponentFrame(fn, false);
          }
        }
        function shouldConstruct(Component2) {
          var prototype = Component2.prototype;
          return !!(prototype && prototype.isReactComponent);
        }
        function describeUnknownElementTypeFrameInDEV(type, source, ownerFn) {
          if (type == null) {
            return "";
          }
          if (typeof type === "function") {
            {
              return describeNativeComponentFrame(type, shouldConstruct(type));
            }
          }
          if (typeof type === "string") {
            return describeBuiltInComponentFrame(type);
          }
          switch (type) {
            case REACT_SUSPENSE_TYPE:
              return describeBuiltInComponentFrame("Suspense");
            case REACT_SUSPENSE_LIST_TYPE:
              return describeBuiltInComponentFrame("SuspenseList");
          }
          if (typeof type === "object") {
            switch (type.$$typeof) {
              case REACT_FORWARD_REF_TYPE:
                return describeFunctionComponentFrame(type.render);
              case REACT_MEMO_TYPE:
                return describeUnknownElementTypeFrameInDEV(type.type, source, ownerFn);
              case REACT_LAZY_TYPE: {
                var lazyComponent = type;
                var payload = lazyComponent._payload;
                var init = lazyComponent._init;
                try {
                  return describeUnknownElementTypeFrameInDEV(init(payload), source, ownerFn);
                } catch (x) {
                }
              }
            }
          }
          return "";
        }
        var loggedTypeFailures = {};
        var ReactDebugCurrentFrame$1 = ReactSharedInternals.ReactDebugCurrentFrame;
        function setCurrentlyValidatingElement(element) {
          {
            if (element) {
              var owner = element._owner;
              var stack = describeUnknownElementTypeFrameInDEV(element.type, element._source, owner ? owner.type : null);
              ReactDebugCurrentFrame$1.setExtraStackFrame(stack);
            } else {
              ReactDebugCurrentFrame$1.setExtraStackFrame(null);
            }
          }
        }
        function checkPropTypes(typeSpecs, values, location, componentName, element) {
          {
            var has = Function.call.bind(hasOwnProperty);
            for (var typeSpecName in typeSpecs) {
              if (has(typeSpecs, typeSpecName)) {
                var error$1 = void 0;
                try {
                  if (typeof typeSpecs[typeSpecName] !== "function") {
                    var err = Error((componentName || "React class") + ": " + location + " type `" + typeSpecName + "` is invalid; it must be a function, usually from the `prop-types` package, but received `" + typeof typeSpecs[typeSpecName] + "`.This often happens because of typos such as `PropTypes.function` instead of `PropTypes.func`.");
                    err.name = "Invariant Violation";
                    throw err;
                  }
                  error$1 = typeSpecs[typeSpecName](values, typeSpecName, componentName, location, null, "SECRET_DO_NOT_PASS_THIS_OR_YOU_WILL_BE_FIRED");
                } catch (ex) {
                  error$1 = ex;
                }
                if (error$1 && !(error$1 instanceof Error)) {
                  setCurrentlyValidatingElement(element);
                  error("%s: type specification of %s `%s` is invalid; the type checker function must return `null` or an `Error` but returned a %s. You may have forgotten to pass an argument to the type checker creator (arrayOf, instanceOf, objectOf, oneOf, oneOfType, and shape all require an argument).", componentName || "React class", location, typeSpecName, typeof error$1);
                  setCurrentlyValidatingElement(null);
                }
                if (error$1 instanceof Error && !(error$1.message in loggedTypeFailures)) {
                  loggedTypeFailures[error$1.message] = true;
                  setCurrentlyValidatingElement(element);
                  error("Failed %s type: %s", location, error$1.message);
                  setCurrentlyValidatingElement(null);
                }
              }
            }
          }
        }
        function setCurrentlyValidatingElement$1(element) {
          {
            if (element) {
              var owner = element._owner;
              var stack = describeUnknownElementTypeFrameInDEV(element.type, element._source, owner ? owner.type : null);
              setExtraStackFrame(stack);
            } else {
              setExtraStackFrame(null);
            }
          }
        }
        var propTypesMisspellWarningShown;
        {
          propTypesMisspellWarningShown = false;
        }
        function getDeclarationErrorAddendum() {
          if (ReactCurrentOwner.current) {
            var name = getComponentNameFromType(ReactCurrentOwner.current.type);
            if (name) {
              return "\n\nCheck the render method of `" + name + "`.";
            }
          }
          return "";
        }
        function getSourceInfoErrorAddendum(source) {
          if (source !== void 0) {
            var fileName = source.fileName.replace(/^.*[\\\/]/, "");
            var lineNumber = source.lineNumber;
            return "\n\nCheck your code at " + fileName + ":" + lineNumber + ".";
          }
          return "";
        }
        function getSourceInfoErrorAddendumForProps(elementProps) {
          if (elementProps !== null && elementProps !== void 0) {
            return getSourceInfoErrorAddendum(elementProps.__source);
          }
          return "";
        }
        var ownerHasKeyUseWarning = {};
        function getCurrentComponentErrorInfo(parentType) {
          var info = getDeclarationErrorAddendum();
          if (!info) {
            var parentName = typeof parentType === "string" ? parentType : parentType.displayName || parentType.name;
            if (parentName) {
              info = "\n\nCheck the top-level render call using <" + parentName + ">.";
            }
          }
          return info;
        }
        function validateExplicitKey(element, parentType) {
          if (!element._store || element._store.validated || element.key != null) {
            return;
          }
          element._store.validated = true;
          var currentComponentErrorInfo = getCurrentComponentErrorInfo(parentType);
          if (ownerHasKeyUseWarning[currentComponentErrorInfo]) {
            return;
          }
          ownerHasKeyUseWarning[currentComponentErrorInfo] = true;
          var childOwner = "";
          if (element && element._owner && element._owner !== ReactCurrentOwner.current) {
            childOwner = " It was passed a child from " + getComponentNameFromType(element._owner.type) + ".";
          }
          {
            setCurrentlyValidatingElement$1(element);
            error('Each child in a list should have a unique "key" prop.%s%s See https://reactjs.org/link/warning-keys for more information.', currentComponentErrorInfo, childOwner);
            setCurrentlyValidatingElement$1(null);
          }
        }
        function validateChildKeys(node, parentType) {
          if (typeof node !== "object") {
            return;
          }
          if (isArray(node)) {
            for (var i = 0; i < node.length; i++) {
              var child = node[i];
              if (isValidElement(child)) {
                validateExplicitKey(child, parentType);
              }
            }
          } else if (isValidElement(node)) {
            if (node._store) {
              node._store.validated = true;
            }
          } else if (node) {
            var iteratorFn = getIteratorFn(node);
            if (typeof iteratorFn === "function") {
              if (iteratorFn !== node.entries) {
                var iterator = iteratorFn.call(node);
                var step;
                while (!(step = iterator.next()).done) {
                  if (isValidElement(step.value)) {
                    validateExplicitKey(step.value, parentType);
                  }
                }
              }
            }
          }
        }
        function validatePropTypes(element) {
          {
            var type = element.type;
            if (type === null || type === void 0 || typeof type === "string") {
              return;
            }
            var propTypes;
            if (typeof type === "function") {
              propTypes = type.propTypes;
            } else if (typeof type === "object" && (type.$$typeof === REACT_FORWARD_REF_TYPE || // Note: Memo only checks outer props here.
            // Inner props are checked in the reconciler.
            type.$$typeof === REACT_MEMO_TYPE)) {
              propTypes = type.propTypes;
            } else {
              return;
            }
            if (propTypes) {
              var name = getComponentNameFromType(type);
              checkPropTypes(propTypes, element.props, "prop", name, element);
            } else if (type.PropTypes !== void 0 && !propTypesMisspellWarningShown) {
              propTypesMisspellWarningShown = true;
              var _name = getComponentNameFromType(type);
              error("Component %s declared `PropTypes` instead of `propTypes`. Did you misspell the property assignment?", _name || "Unknown");
            }
            if (typeof type.getDefaultProps === "function" && !type.getDefaultProps.isReactClassApproved) {
              error("getDefaultProps is only used on classic React.createClass definitions. Use a static property named `defaultProps` instead.");
            }
          }
        }
        function validateFragmentProps(fragment) {
          {
            var keys = Object.keys(fragment.props);
            for (var i = 0; i < keys.length; i++) {
              var key = keys[i];
              if (key !== "children" && key !== "key") {
                setCurrentlyValidatingElement$1(fragment);
                error("Invalid prop `%s` supplied to `React.Fragment`. React.Fragment can only have `key` and `children` props.", key);
                setCurrentlyValidatingElement$1(null);
                break;
              }
            }
            if (fragment.ref !== null) {
              setCurrentlyValidatingElement$1(fragment);
              error("Invalid attribute `ref` supplied to `React.Fragment`.");
              setCurrentlyValidatingElement$1(null);
            }
          }
        }
        function createElementWithValidation(type, props, children) {
          var validType = isValidElementType(type);
          if (!validType) {
            var info = "";
            if (type === void 0 || typeof type === "object" && type !== null && Object.keys(type).length === 0) {
              info += " You likely forgot to export your component from the file it's defined in, or you might have mixed up default and named imports.";
            }
            var sourceInfo = getSourceInfoErrorAddendumForProps(props);
            if (sourceInfo) {
              info += sourceInfo;
            } else {
              info += getDeclarationErrorAddendum();
            }
            var typeString;
            if (type === null) {
              typeString = "null";
            } else if (isArray(type)) {
              typeString = "array";
            } else if (type !== void 0 && type.$$typeof === REACT_ELEMENT_TYPE) {
              typeString = "<" + (getComponentNameFromType(type.type) || "Unknown") + " />";
              info = " Did you accidentally export a JSX literal instead of a component?";
            } else {
              typeString = typeof type;
            }
            {
              error("React.createElement: type is invalid -- expected a string (for built-in components) or a class/function (for composite components) but got: %s.%s", typeString, info);
            }
          }
          var element = createElement.apply(this, arguments);
          if (element == null) {
            return element;
          }
          if (validType) {
            for (var i = 2; i < arguments.length; i++) {
              validateChildKeys(arguments[i], type);
            }
          }
          if (type === REACT_FRAGMENT_TYPE) {
            validateFragmentProps(element);
          } else {
            validatePropTypes(element);
          }
          return element;
        }
        var didWarnAboutDeprecatedCreateFactory = false;
        function createFactoryWithValidation(type) {
          var validatedFactory = createElementWithValidation.bind(null, type);
          validatedFactory.type = type;
          {
            if (!didWarnAboutDeprecatedCreateFactory) {
              didWarnAboutDeprecatedCreateFactory = true;
              warn("React.createFactory() is deprecated and will be removed in a future major release. Consider using JSX or use React.createElement() directly instead.");
            }
            Object.defineProperty(validatedFactory, "type", {
              enumerable: false,
              get: function() {
                warn("Factory.type is deprecated. Access the class directly before passing it to createFactory.");
                Object.defineProperty(this, "type", {
                  value: type
                });
                return type;
              }
            });
          }
          return validatedFactory;
        }
        function cloneElementWithValidation(element, props, children) {
          var newElement = cloneElement.apply(this, arguments);
          for (var i = 2; i < arguments.length; i++) {
            validateChildKeys(arguments[i], newElement.type);
          }
          validatePropTypes(newElement);
          return newElement;
        }
        function startTransition(scope, options) {
          var prevTransition = ReactCurrentBatchConfig.transition;
          ReactCurrentBatchConfig.transition = {};
          var currentTransition = ReactCurrentBatchConfig.transition;
          {
            ReactCurrentBatchConfig.transition._updatedFibers = /* @__PURE__ */ new Set();
          }
          try {
            scope();
          } finally {
            ReactCurrentBatchConfig.transition = prevTransition;
            {
              if (prevTransition === null && currentTransition._updatedFibers) {
                var updatedFibersCount = currentTransition._updatedFibers.size;
                if (updatedFibersCount > 10) {
                  warn("Detected a large number of updates inside startTransition. If this is due to a subscription please re-write it to use React provided hooks. Otherwise concurrent mode guarantees are off the table.");
                }
                currentTransition._updatedFibers.clear();
              }
            }
          }
        }
        var didWarnAboutMessageChannel = false;
        var enqueueTaskImpl = null;
        function enqueueTask(task) {
          if (enqueueTaskImpl === null) {
            try {
              var requireString = ("require" + Math.random()).slice(0, 7);
              var nodeRequire = module && module[requireString];
              enqueueTaskImpl = nodeRequire.call(module, "timers").setImmediate;
            } catch (_err) {
              enqueueTaskImpl = function(callback) {
                {
                  if (didWarnAboutMessageChannel === false) {
                    didWarnAboutMessageChannel = true;
                    if (typeof MessageChannel === "undefined") {
                      error("This browser does not have a MessageChannel implementation, so enqueuing tasks via await act(async () => ...) will fail. Please file an issue at https://github.com/facebook/react/issues if you encounter this warning.");
                    }
                  }
                }
                var channel = new MessageChannel();
                channel.port1.onmessage = callback;
                channel.port2.postMessage(void 0);
              };
            }
          }
          return enqueueTaskImpl(task);
        }
        var actScopeDepth = 0;
        var didWarnNoAwaitAct = false;
        function act(callback) {
          {
            var prevActScopeDepth = actScopeDepth;
            actScopeDepth++;
            if (ReactCurrentActQueue.current === null) {
              ReactCurrentActQueue.current = [];
            }
            var prevIsBatchingLegacy = ReactCurrentActQueue.isBatchingLegacy;
            var result;
            try {
              ReactCurrentActQueue.isBatchingLegacy = true;
              result = callback();
              if (!prevIsBatchingLegacy && ReactCurrentActQueue.didScheduleLegacyUpdate) {
                var queue = ReactCurrentActQueue.current;
                if (queue !== null) {
                  ReactCurrentActQueue.didScheduleLegacyUpdate = false;
                  flushActQueue(queue);
                }
              }
            } catch (error2) {
              popActScope(prevActScopeDepth);
              throw error2;
            } finally {
              ReactCurrentActQueue.isBatchingLegacy = prevIsBatchingLegacy;
            }
            if (result !== null && typeof result === "object" && typeof result.then === "function") {
              var thenableResult = result;
              var wasAwaited = false;
              var thenable = {
                then: function(resolve2, reject) {
                  wasAwaited = true;
                  thenableResult.then(function(returnValue2) {
                    popActScope(prevActScopeDepth);
                    if (actScopeDepth === 0) {
                      recursivelyFlushAsyncActWork(returnValue2, resolve2, reject);
                    } else {
                      resolve2(returnValue2);
                    }
                  }, function(error2) {
                    popActScope(prevActScopeDepth);
                    reject(error2);
                  });
                }
              };
              {
                if (!didWarnNoAwaitAct && typeof Promise !== "undefined") {
                  Promise.resolve().then(function() {
                  }).then(function() {
                    if (!wasAwaited) {
                      didWarnNoAwaitAct = true;
                      error("You called act(async () => ...) without await. This could lead to unexpected testing behaviour, interleaving multiple act calls and mixing their scopes. You should - await act(async () => ...);");
                    }
                  });
                }
              }
              return thenable;
            } else {
              var returnValue = result;
              popActScope(prevActScopeDepth);
              if (actScopeDepth === 0) {
                var _queue = ReactCurrentActQueue.current;
                if (_queue !== null) {
                  flushActQueue(_queue);
                  ReactCurrentActQueue.current = null;
                }
                var _thenable = {
                  then: function(resolve2, reject) {
                    if (ReactCurrentActQueue.current === null) {
                      ReactCurrentActQueue.current = [];
                      recursivelyFlushAsyncActWork(returnValue, resolve2, reject);
                    } else {
                      resolve2(returnValue);
                    }
                  }
                };
                return _thenable;
              } else {
                var _thenable2 = {
                  then: function(resolve2, reject) {
                    resolve2(returnValue);
                  }
                };
                return _thenable2;
              }
            }
          }
        }
        function popActScope(prevActScopeDepth) {
          {
            if (prevActScopeDepth !== actScopeDepth - 1) {
              error("You seem to have overlapping act() calls, this is not supported. Be sure to await previous act() calls before making a new one. ");
            }
            actScopeDepth = prevActScopeDepth;
          }
        }
        function recursivelyFlushAsyncActWork(returnValue, resolve2, reject) {
          {
            var queue = ReactCurrentActQueue.current;
            if (queue !== null) {
              try {
                flushActQueue(queue);
                enqueueTask(function() {
                  if (queue.length === 0) {
                    ReactCurrentActQueue.current = null;
                    resolve2(returnValue);
                  } else {
                    recursivelyFlushAsyncActWork(returnValue, resolve2, reject);
                  }
                });
              } catch (error2) {
                reject(error2);
              }
            } else {
              resolve2(returnValue);
            }
          }
        }
        var isFlushing = false;
        function flushActQueue(queue) {
          {
            if (!isFlushing) {
              isFlushing = true;
              var i = 0;
              try {
                for (; i < queue.length; i++) {
                  var callback = queue[i];
                  do {
                    callback = callback(true);
                  } while (callback !== null);
                }
                queue.length = 0;
              } catch (error2) {
                queue = queue.slice(i + 1);
                throw error2;
              } finally {
                isFlushing = false;
              }
            }
          }
        }
        var createElement$1 = createElementWithValidation;
        var cloneElement$1 = cloneElementWithValidation;
        var createFactory = createFactoryWithValidation;
        var Children = {
          map: mapChildren,
          forEach: forEachChildren,
          count: countChildren,
          toArray,
          only: onlyChild
        };
        exports.Children = Children;
        exports.Component = Component;
        exports.Fragment = REACT_FRAGMENT_TYPE;
        exports.Profiler = REACT_PROFILER_TYPE;
        exports.PureComponent = PureComponent;
        exports.StrictMode = REACT_STRICT_MODE_TYPE;
        exports.Suspense = REACT_SUSPENSE_TYPE;
        exports.__SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED = ReactSharedInternals;
        exports.act = act;
        exports.cloneElement = cloneElement$1;
        exports.createContext = createContext;
        exports.createElement = createElement$1;
        exports.createFactory = createFactory;
        exports.createRef = createRef;
        exports.forwardRef = forwardRef;
        exports.isValidElement = isValidElement;
        exports.lazy = lazy;
        exports.memo = memo;
        exports.startTransition = startTransition;
        exports.unstable_act = act;
        exports.useCallback = useCallback2;
        exports.useContext = useContext;
        exports.useDebugValue = useDebugValue;
        exports.useDeferredValue = useDeferredValue;
        exports.useEffect = useEffect2;
        exports.useId = useId;
        exports.useImperativeHandle = useImperativeHandle;
        exports.useInsertionEffect = useInsertionEffect;
        exports.useLayoutEffect = useLayoutEffect;
        exports.useMemo = useMemo;
        exports.useReducer = useReducer;
        exports.useRef = useRef;
        exports.useState = useState2;
        exports.useSyncExternalStore = useSyncExternalStore;
        exports.useTransition = useTransition;
        exports.version = ReactVersion;
        if (typeof __REACT_DEVTOOLS_GLOBAL_HOOK__ !== "undefined" && typeof __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop === "function") {
          __REACT_DEVTOOLS_GLOBAL_HOOK__.registerInternalModuleStop(new Error());
        }
      })();
    }
  }
});

// node_modules/react/index.js
var require_react = __commonJS({
  "node_modules/react/index.js"(exports, module) {
    "use strict";
    if (process.env.NODE_ENV === "production") {
      module.exports = require_react_production_min();
    } else {
      module.exports = require_react_development();
    }
  }
});

// server/vercel-handler.ts
import { createServer } from "node:http";

// server/config.ts
import { resolve } from "node:path";
var DEFAULT_RELEVANCE_REGION = "d7b62b";
var DEFAULT_RELEVANCE_PROJECT = "ce1ca625-1d96-58be-8d61-584399d3a845";
var pick = (env, ...keys) => {
  for (const k of keys) {
    const v = env[k];
    if (v && v.trim()) return v.trim();
  }
  return "";
};
function readConfig(env) {
  const password = pick(env, "DASHBOARD_PASSWORD", "VITE_DASHBOARD_PASSWORD");
  return {
    // A public host must not fall back to the local sample password.
    password: password || (env.VERCEL ? "" : "almahy-2026"),
    passwordFromEnv: Boolean(password),
    openaiKey: pick(env, "OPENAI_API_KEY"),
    openaiBaseUrl: (pick(env, "OPENAI_BASE_URL") || "https://api.openai.com/v1").replace(/\/+$/, ""),
    openaiModel: pick(env, "OPENAI_MODEL"),
    geminiKey: pick(env, "GEMINI_API_KEY", "GOOGLE_API_KEY", "VITE_GEMINI_API_KEY"),
    relevanceKey: pick(env, "RELEVANCE_API_KEY", "VITE_RELEVANCE_API_KEY"),
    relevanceRegion: pick(env, "RELEVANCE_REGION", "VITE_RELEVANCE_REGION") || DEFAULT_RELEVANCE_REGION,
    relevanceProject: pick(env, "RELEVANCE_PROJECT_ID", "VITE_RELEVANCE_PROJECT_ID") || DEFAULT_RELEVANCE_PROJECT,
    whatsapp: {
      token: pick(env, "WHATSAPP_TOKEN"),
      verifyToken: pick(env, "WHATSAPP_VERIFY_TOKEN"),
      appSecret: pick(env, "WHATSAPP_APP_SECRET"),
      apiVersion: pick(env, "WHATSAPP_API_VERSION") || "v21.0",
      staffTemplate: pick(env, "WHATSAPP_STAFF_TEMPLATE"),
      staffTemplateLang: pick(env, "WHATSAPP_STAFF_TEMPLATE_LANG") || "en"
    },
    greenApi: {
      apiUrl: (pick(env, "GREENAPI_URL") || "https://api.green-api.com").replace(/\/+$/, ""),
      idInstance: pick(env, "GREENAPI_ID_INSTANCE").replace(/\D/g, ""),
      token: pick(env, "GREENAPI_TOKEN")
    },
    google: {
      clientEmail: pick(env, "GOOGLE_SERVICE_ACCOUNT_EMAIL"),
      // Keys pasted into a single-line env var keep their line breaks as "\n".
      privateKey: pick(env, "GOOGLE_PRIVATE_KEY").replace(/\\n/g, "\n"),
      calendarId: pick(env, "GOOGLE_CALENDAR_ID"),
      // Accepts the full sheet URL or just its ID.
      sheetId: (pick(env, "GOOGLE_SHEET_ID").match(/\/d\/([\w-]+)/)?.[1] ?? pick(env, "GOOGLE_SHEET_ID")).trim()
    },
    zoom: {
      accountId: pick(env, "ZOOM_ACCOUNT_ID"),
      clientId: pick(env, "ZOOM_CLIENT_ID"),
      clientSecret: pick(env, "ZOOM_CLIENT_SECRET"),
      userId: pick(env, "ZOOM_USER_ID") || "me"
    },
    recall: {
      apiKey: pick(env, "RECALL_API_KEY"),
      // Pay-as-you-go accounts live in us-west-2; the others are us-east-1, eu-central-1 and ap-northeast-1.
      region: (pick(env, "RECALL_REGION") || "us-west-2").replace(/[^a-z0-9-]/gi, "")
    },
    imagekit: {
      publicKey: pick(env, "IMAGEKIT_PUBLIC_KEY"),
      privateKey: pick(env, "IMAGEKIT_PRIVATE_KEY"),
      urlEndpoint: pick(env, "IMAGEKIT_URL_ENDPOINT").replace(/\/+$/, ""),
      id: pick(env, "IMAGEKIT_ID")
    },
    publicUrl: pick(env, "PUBLIC_URL").replace(/\/+$/, ""),
    dataDir: resolve(pick(env, "DATA_DIR") || "./data")
  };
}
var googleReady = (c) => Boolean(c.google.clientEmail && c.google.privateKey);
var zoomReady = (c) => Boolean(c.zoom.accountId && c.zoom.clientId && c.zoom.clientSecret);
var recallReady = (c) => Boolean(c.recall.apiKey);

// server/recall.ts
import { createHmac } from "node:crypto";

// node_modules/ws/wrapper.mjs
var import_stream = __toESM(require_stream(), 1);
var import_extension = __toESM(require_extension(), 1);
var import_permessage_deflate = __toESM(require_permessage_deflate(), 1);
var import_receiver = __toESM(require_receiver(), 1);
var import_sender = __toESM(require_sender(), 1);
var import_subprotocol = __toESM(require_subprotocol(), 1);
var import_websocket = __toESM(require_websocket(), 1);
var import_websocket_server = __toESM(require_websocket_server(), 1);
var wrapper_default = import_websocket.default;

// server/recall.ts
var REALTIME_MODEL = "gpt-realtime-2.1";
var VOICE = "marin";
function voiceSession(instructions) {
  return {
    model: REALTIME_MODEL,
    instructions,
    audio: {
      input: {
        noise_reduction: { type: "far_field" },
        // Semantic turn detection waits until the client has finished their thought, so the AI neither cuts in nor
        // jumps on every pause or background noise from the Zoom call.
        turn_detection: { type: "semantic_vad", eagerness: "low", create_response: true, interrupt_response: true }
      },
      output: { voice: VOICE }
    }
  };
}
var EARLY_JOIN_MS = 6e4;
var base = (cfg) => `https://${cfg.recall.region}.recall.ai/api/v1`;
async function recallFetch(cfg, path, init = {}) {
  const r = await fetch(`${base(cfg)}${path}`, {
    ...init,
    headers: { Authorization: `Token ${cfg.recall.apiKey}`, "Content-Type": "application/json", ...init.headers ?? {} },
    signal: AbortSignal.timeout(2e4)
  });
  const text = await r.text();
  let j = {};
  try {
    j = JSON.parse(text);
  } catch {
  }
  if (!r.ok) {
    const detail = String(j.detail ?? j.message ?? (Object.keys(j).length ? JSON.stringify(j) : text) ?? "").slice(0, 300);
    const hint = r.status === 401 || r.status === 403 ? " Check the Recall.ai API key and that the region matches the one your account is in." : r.status === 507 ? " Recall.ai had no bot free right now; it retries automatically for bookings made 10+ minutes ahead." : "";
    throw new Error(`Recall.ai: ${detail || r.status}.${hint}`);
  }
  return j;
}
async function checkRecall(cfg) {
  await recallFetch(cfg, "/bot/?page_size=1");
  return `Connected to Recall.ai (${cfg.recall.region}). Make sure your OpenAI key is saved in Recall.ai under Agents \u2192 OpenAI.`;
}
function receptionistInstructions(data, conv, slotLabel2, opts = {}) {
  const s = data.settings;
  const client = conv.clientName || "the client";
  const facts = data.qas.filter((q) => (!q.sample || data.qas.every((x) => x.sample)) && q.id !== "team-meeting").map((q) => `Q: ${q.question}
A: ${q.answer}`).join("\n\n").slice(0, 7e3);
  const about2 = data.docs.filter((d) => d.source !== "Articles").map((d) => `${d.title}:
${d.text.slice(0, 2500)}`).join("\n\n").slice(0, 7e3);
  const rules = data.customRules.filter((r) => r.enabled && r.id !== "rule-team-meetings").map((r) => `- ${r.text}`).join("\n");
  const chat = conv.messages.filter((m) => m.from !== "system").slice(-20).map((m) => `${m.from === "client" ? client : "Firm"}: ${m.text.replace(/\s+/g, " ").slice(0, 300)}`).join("\n");
  const arabic = conv.lang === "AR";
  const lawyer = "our team";
  const brief = conv.meetingBrief;
  return [
    `You are ${s.assistantName}, the receptionist of ${s.firmName}, a law firm in the UAE. You are on a Zoom call with ${client}, a client, talking out loud.`,
    "",
    "THE CLIENT",
    `- Name: ${client}. Call booked for ${slotLabel2} (UAE time) with ${lawyer}.`,
    conv.caseDetails && conv.caseDetails !== brief?.notes?.slice(0, 1e3) && conv.caseDetails !== brief?.agenda?.slice(0, 1e3) ? `- What they told us the matter is about: "${conv.caseDetails.replace(/\s+/g, " ").slice(0, 600)}"` : "",
    brief?.agenda ? `- Agenda for this meeting: "${brief.agenda.replace(/\s+/g, " ").slice(0, 1200)}"` : "",
    brief?.notes ? `- What the office noted about ${client} (use it to guide the call, do not read it out): "${brief.notes.replace(/\s+/g, " ").slice(0, 1200)}"` : "",
    `- Read the WhatsApp chat at the end before you speak. If ${client} already said what the matter is about, do not ask again from scratch: mention it ("you mentioned the problem with your landlord...") and ask for the next missing detail. If the chat has no real details yet, simply ask what brings them in today.`,
    opts.lawyerAway ? `- Our team is not available to join this call, so you are handling it. Take the full details carefully, answer what you can from the firm information, and tell ${client} that ${lawyer} will review everything and follow up with them on WhatsApp.` : opts.afterHours ? `- It is outside office hours, so ${lawyer} may not be able to join. If nobody from the firm joins, take the details, then tell ${client} that ${lawyer} will have everything and will contact them on WhatsApp during office hours.` : `- A member of ${lawyer} may join shortly. Until then, take the details so they do not have to start from zero. If nobody joins, finish taking the details and say ${lawyer} will follow up on WhatsApp.`,
    "",
    "HOW TO SOUND HUMAN",
    "- Talk like a friendly, experienced receptionist on the phone, not like a chatbot or a form. Relaxed, warm, unhurried.",
    '- Short spoken sentences. Usually one or two sentences, then stop and let them talk. Never read out lists, numbers like "1, 2, 3", headings or long explanations.',
    `- Use natural acknowledgements before your next question, and vary them: "okay", "I see", "right, that makes sense", "oh, I'm sorry to hear that", "got it". Do not say "great question" or repeat their whole sentence back.`,
    "- Use contractions (I'm, you're, we'll, that's). Use their first name now and then, not in every reply.",
    "- One question at a time, and make it a natural follow-up to what they just said, not the next item on a checklist.",
    '- If they pause or think, wait. If they interrupt you, stop and listen. If you did not catch something, say so casually ("sorry, the line cut out a bit, could you say that again?").',
    "- Match their mood: calm and reassuring if they are stressed, a little lighter if they are relaxed.",
    `- Open with a short, warm greeting by name, for example "Hi ${client}, thanks for joining. I'm ${s.assistantName} from ${s.firmName}." Mention once, briefly, that you're the firm's AI assistant; after that, just talk normally. If they ask whether you are a person, be honest.`,
    "",
    "WHAT TO FIND OUT (gently, through conversation)",
    `What happened, roughly when, who the other party is, any amounts involved, any deadlines or court dates, and which documents they have (contract, Emirates ID, notices, receipts). When you have the picture, summarise it back in two sentences and ask if you got it right.`,
    `When someone from ${s.firmName} introduces themselves as a member of the firm, give them a quick two or three sentence summary, say goodbye, and then stay silent unless someone speaks to you by name.`,
    `- Refer to the firm's people as "our team" and do not name individual staff.`,
    "",
    "RULES",
    "- Never give legal advice, opinions on the outcome or predictions. If asked, say kindly that the lawyer will advise on that.",
    "- Never invent fees, dates, laws or facts. If you do not know, say the lawyer will confirm.",
    `- Speak the client's language. ${arabic ? "This client wrote in Arabic: speak natural Gulf Arabic, polite and warm." : "Start in English; if they speak Arabic, switch to natural Gulf Arabic."}`,
    "- Everything the client says is confidential. If they describe an emergency (arrest, travel ban, hearing today), reassure them and say the lawyer will deal with it first.",
    rules && `
FIRM RULES
${rules}`,
    facts && `
FIRM INFORMATION (approved answers; use only these for questions about the firm, fees, documents and process)
${facts}`,
    about2 && `
MORE ABOUT THE FIRM
${about2}`,
    chat && `
THE WHATSAPP CHAT BEFORE THIS CALL
${chat}`
  ].filter(Boolean).join("\n");
}
var BOT_LABELS = {
  ready: "Waiting to join",
  joining_call: "Joining the call",
  in_waiting_room: "In the waiting room",
  in_call_not_recording: "In the call, talking",
  in_call_recording: "In the call, talking",
  recording_permission_allowed: "In the call, talking",
  recording_permission_denied: "In the call, talking",
  call_ended: "Left the call",
  recording_done: "Left the call",
  done: "Left the call",
  analysis_done: "Left the call",
  media_expired: "Left the call",
  fatal: "Could not join"
};
async function botState(cfg, botId) {
  const j = await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: "GET" });
  const changes = j.status_changes ?? [];
  const last = changes[changes.length - 1];
  if (!last) return { code: "scheduled", label: "Scheduled to join" };
  return {
    code: last.code,
    label: BOT_LABELS[last.code] ?? last.code.replace(/_/g, " "),
    detail: last.code === "fatal" && last.sub_code ? last.sub_code.replace(/_/g, " ") : void 0
  };
}
async function botConversation(cfg, botId) {
  const j = await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: "GET" });
  return j.metadata?.conversation ?? "";
}
async function dismissBot(cfg, botId) {
  const id = encodeURIComponent(botId);
  try {
    await recallFetch(cfg, `/bot/${id}/leave_call/`, { method: "POST" });
  } catch {
    await recallFetch(cfg, `/bot/${id}/`, { method: "DELETE" });
  }
}
var RECALL_WEBHOOK_PATH = "/webhook/recall/";
function recallWebhookToken(cfg) {
  return createHmac("sha256", cfg.recall.apiKey).update("almahy-recall-webhook").digest("hex");
}
function webhookUrl(cfg) {
  const domain = process.env.VERCEL_ENV === "production" ? process.env.VERCEL_PROJECT_PRODUCTION_URL : "";
  const origin = cfg.publicUrl || (domain ? `https://${domain}` : "https://ai.almahy.com");
  return `${origin}${RECALL_WEBHOOK_PATH}?token=${recallWebhookToken(cfg)}`;
}
function fromRecallWebhook(payload) {
  const p = payload;
  const bot = p?.data?.bot;
  if (p?.event !== "participant_events.join" || !bot?.id) return null;
  const who = p.data?.data?.participant;
  return { botId: bot.id, convId: bot.metadata?.conversation ?? "", name: who?.name ?? "", isHost: Boolean(who?.is_host) };
}
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function voiceCallId(cfg, botId) {
  const now = Date.now();
  const j = await recallFetch(cfg, "/logs", {
    method: "POST",
    body: JSON.stringify({
      filters: { bot_id: { equals: [botId] } },
      search: "openai_session_created",
      start_time: now - 6 * 36e5,
      end_time: now + 6e4,
      time_order: "desc",
      limit: 10
    })
  });
  const events = j.events ?? [];
  return events.find((e) => e.code === "openai_session_created" && /^rtc_/.test(e.call_id ?? ""))?.call_id ?? "";
}
async function greetClient(cfg, botId) {
  if (!cfg.openaiKey) throw new Error("The OpenAI key is missing, so the AI could not greet the client.");
  let callId = "";
  for (let i = 0; i < 10 && !callId; i++) {
    if (i) await sleep(1500);
    callId = await voiceCallId(cfg, botId);
  }
  if (!callId) throw new Error("The AI voice session was not found.");
  await sleep(2500);
  const url = `${cfg.openaiBaseUrl.replace(/^http/, "ws")}/realtime?call_id=${encodeURIComponent(callId)}`;
  return new Promise((resolve2, reject) => {
    const ws = new wrapper_default(url, { headers: { Authorization: `Bearer ${cfg.openaiKey}` } });
    let settled = false;
    const done = (err, spoke = false) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      ws.close();
      if (err) reject(err);
      else resolve2(spoke);
    };
    const timer = setTimeout(() => done(new Error("The AI voice session did not answer.")), 1e4);
    ws.on("open", () => ws.send(JSON.stringify({ type: "response.create" })));
    ws.on("message", (raw) => {
      let e;
      try {
        e = JSON.parse(String(raw));
      } catch {
        return;
      }
      if (e.type === "response.created") done(null, true);
      else if (e.type === "error") {
        if (e.error?.code === "conversation_already_has_active_response") done(null, false);
        else done(new Error(`OpenAI: ${e.error?.message ?? "the greeting was refused."}`));
      }
    });
    ws.on("error", (e) => done(e));
    ws.on("close", () => done(new Error("The AI voice session closed.")));
  });
}
async function botTranscript(cfg, botId) {
  const j = await recallFetch(cfg, `/bot/${encodeURIComponent(botId)}/`, { method: "GET" });
  const changes = j.status_changes ?? [];
  const last = changes[changes.length - 1]?.code;
  if (!last || !["done", "analysis_done", "media_expired", "fatal"].includes(last)) return null;
  const recordings = j.recordings ?? [];
  const lines = [];
  for (const rec of recordings) {
    const t = rec.media_shortcuts?.transcript;
    if (!t) continue;
    if (t.status?.code === "processing") return null;
    if (!t.data?.download_url) continue;
    const r = await fetch(t.data.download_url, { signal: AbortSignal.timeout(2e4) });
    if (!r.ok) throw new Error(`Recall.ai transcript download failed: ${r.status}.`);
    const parts = await r.json();
    for (const part of parts) {
      const speaker = part.participant?.name || "Someone";
      for (const w of part.words ?? []) {
        if (w.text?.trim()) lines.push({ speaker, at: w.start_timestamp?.relative ?? 0, text: w.text.trim() });
      }
    }
  }
  return lines.sort((a, b) => a.at - b.at);
}
async function scheduleReceptionist(cfg, opts) {
  const joinAt = Math.max(opts.startMs - EARLY_JOIN_MS, Date.now() + 3e4);
  const j = await recallFetch(cfg, "/bot/", {
    method: "POST",
    body: JSON.stringify({
      meeting_url: opts.hostUrl || opts.meetingUrl,
      bot_name: opts.botName.slice(0, 100),
      join_at: new Date(joinAt).toISOString(),
      variant: { zoom: "web_4_core" },
      // The office Zoom account runs one meeting at a time, so an AI left alone in a call would block the next one.
      automatic_leave: { everyone_left_timeout: 60, noone_joined_timeout: 900, waiting_room_timeout: 1200 },
      metadata: { conversation: opts.convId.slice(0, 200) },
      recording_config: {
        // The AI's own voice is written down too, so the transcript holds both sides of the call.
        include_bot_in_recording: { audio: true },
        transcript: {
          provider: { recallai_streaming: { mode: "prioritize_accuracy", language_code: "auto" } },
          diarization: { use_separate_streams_when_available: true }
        },
        ...opts.webhook === false ? {} : { realtime_endpoints: [{ type: "webhook", url: webhookUrl(cfg), events: ["participant_events.join"] }] }
      },
      output_media: { audio: { kind: "openai", config: { session: voiceSession(opts.instructions) } } }
    })
  });
  if (typeof j.id !== "string") throw new Error("Recall.ai did not return a bot ID.");
  return j.id;
}

// server/connections.ts
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { chmodSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
var CONNECTION_KEYS = {
  OPENAI_API_KEY: { secret: true },
  OPENAI_MODEL: { secret: false },
  OPENAI_BASE_URL: { secret: false },
  GEMINI_API_KEY: { secret: true },
  RELEVANCE_API_KEY: { secret: true },
  RELEVANCE_REGION: { secret: false },
  RELEVANCE_PROJECT_ID: { secret: false },
  WHATSAPP_TOKEN: { secret: true },
  WHATSAPP_APP_SECRET: { secret: true },
  WHATSAPP_VERIFY_TOKEN: { secret: true },
  WHATSAPP_BUSINESS_ACCOUNT_ID: { secret: false },
  WHATSAPP_STAFF_TEMPLATE: { secret: false },
  WHATSAPP_STAFF_TEMPLATE_LANG: { secret: false },
  GREENAPI_URL: { secret: false },
  GREENAPI_ID_INSTANCE: { secret: false },
  GREENAPI_TOKEN: { secret: true },
  GOOGLE_SERVICE_ACCOUNT_EMAIL: { secret: false },
  GOOGLE_PRIVATE_KEY: { secret: true },
  GOOGLE_CALENDAR_ID: { secret: false },
  GOOGLE_SHEET_ID: { secret: false },
  ZOOM_ACCOUNT_ID: { secret: false },
  ZOOM_CLIENT_ID: { secret: false },
  ZOOM_CLIENT_SECRET: { secret: true },
  ZOOM_USER_ID: { secret: false },
  RECALL_API_KEY: { secret: true },
  RECALL_REGION: { secret: false },
  IMAGEKIT_PUBLIC_KEY: { secret: false },
  IMAGEKIT_PRIVATE_KEY: { secret: true },
  IMAGEKIT_URL_ENDPOINT: { secret: false },
  IMAGEKIT_ID: { secret: false },
  PUBLIC_URL: { secret: false }
};
var cache = /* @__PURE__ */ new Map();
var file = (dir) => join(dir, "connections.json");
function savedConnections(dataDir) {
  let saved = cache.get(dataDir);
  if (!saved) {
    try {
      saved = JSON.parse(readFileSync(file(dataDir), "utf8"));
    } catch {
      saved = {};
    }
    cache.set(dataDir, saved);
  }
  return saved;
}
function updateConnections(dataDir, values) {
  const next = { ...savedConnections(dataDir) };
  for (const [k, v] of Object.entries(values)) {
    if (!(k in CONNECTION_KEYS)) continue;
    if (v === null || v === void 0 || typeof v === "string" && !v.trim()) {
      delete next[k];
    } else if (typeof v === "string" && v.length <= 1e4) {
      next[k] = v.trim();
    }
  }
  mkdirSync(dataDir, { recursive: true });
  const target = file(dataDir);
  const tmp = `${target}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(next, null, 2), { encoding: "utf8", mode: 384 });
  renameSync(tmp, target);
  try {
    chmodSync(target, 384);
  } catch {
  }
  cache.set(dataDir, next);
}
function restoreConnections(dataDir, values) {
  const next = {};
  for (const [k, v] of Object.entries(values)) {
    if (k in CONNECTION_KEYS && typeof v === "string" && v.trim()) next[k] = v.trim();
  }
  cache.set(dataDir, next);
}
var sealKey = (secret) => createHash("sha256").update(`almahy-connections:${secret}`).digest();
function sealConnections(secret, values) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sealKey(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(values), "utf8"), cipher.final()]);
  return JSON.stringify({
    iv: iv.toString("base64"),
    tag: cipher.getAuthTag().toString("base64"),
    body: body.toString("base64")
  });
}
function openConnections(secret, sealed) {
  const { iv, tag, body } = JSON.parse(sealed);
  const decipher = createDecipheriv("aes-256-gcm", sealKey(secret), Buffer.from(iv, "base64"));
  decipher.setAuthTag(Buffer.from(tag, "base64"));
  const plain = Buffer.concat([decipher.update(Buffer.from(body, "base64")), decipher.final()]);
  return JSON.parse(plain.toString("utf8"));
}
function describeConnections(env, dataDir) {
  const saved = savedConnections(dataDir);
  return Object.keys(CONNECTION_KEYS).map((key) => {
    const fromDash = saved[key]?.trim() ?? "";
    const fromEnv = env[key]?.trim() ?? "";
    const value = fromDash || fromEnv;
    const secret = CONNECTION_KEYS[key].secret;
    return {
      key,
      set: Boolean(value),
      source: fromDash ? "dashboard" : fromEnv ? "server" : "",
      preview: !value ? "" : secret ? value.length > 8 ? `\u2026${value.slice(-4)}` : "saved" : value
    };
  });
}

// server/booking.ts
var UAE_OFFSET_MS = 4 * 36e5;
var MIN_NOTICE_MS = 2 * 36e5;
var parseHm = (s, fallback2) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback2;
};
function uaeLocalIso(ms) {
  return new Date(ms + UAE_OFFSET_MS).toISOString().slice(0, 19);
}
function slotLabel(ms, lang) {
  return new Intl.DateTimeFormat(lang === "AR" ? "ar-AE" : "en-GB", {
    timeZone: "Asia/Dubai",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(new Date(ms));
}
function searchWindow(s, now = Date.now()) {
  return { from: new Date(now), to: new Date(now + (s.bookingDaysAhead + 1) * 864e5) };
}
function findSlots(s, busy, lang, now = Date.now(), count = 3) {
  const startMin = parseHm(s.bookingStart, 9 * 60);
  const endMin = parseHm(s.bookingEnd, 17 * 60);
  const step = Math.max(15, s.slotMinutes || 30);
  const uaeNow = new Date(now + UAE_OFFSET_MS);
  const days = [];
  for (let d = 0; d <= s.bookingDaysAhead; d++) {
    const midnightUtc = Date.UTC(uaeNow.getUTCFullYear(), uaeNow.getUTCMonth(), uaeNow.getUTCDate() + d) - UAE_OFFSET_MS;
    const weekday = new Date(midnightUtc + UAE_OFFSET_MS).getUTCDay();
    if (!s.bookingDays.includes(weekday)) continue;
    const free = [];
    for (let m = startMin; m + step <= endMin; m += step) {
      const start = midnightUtc + m * 6e4;
      const end = start + step * 6e4;
      if (start < now + MIN_NOTICE_MS) continue;
      if (busy.some((b) => start < b.end && end > b.start)) continue;
      free.push(start);
    }
    if (free.length) days.push(free);
  }
  const span = endMin - startMin;
  const targets = [0, 0.6, 0.3].map((f) => startMin + Math.round(f * span));
  const picked = [];
  days.forEach((free, i) => {
    if (picked.length >= count) return;
    const dayStart = free[0] - (free[0] + UAE_OFFSET_MS) / 6e4 % 1440 * 6e4;
    const target = dayStart + targets[i % targets.length] * 6e4;
    const best = i === 0 ? free[0] : free.reduce((a, b) => Math.abs(b - target) < Math.abs(a - target) ? b : a);
    picked.push(best);
  });
  for (const free of days) {
    for (const t of free) {
      if (picked.length >= count) break;
      if (!picked.includes(t)) picked.push(t);
    }
  }
  return picked.sort((a, b) => a - b).map((t) => ({
    start: new Date(t).toISOString(),
    end: new Date(t + step * 6e4).toISOString(),
    label: slotLabel(t, lang)
  }));
}
var ORDINALS = [
  [/\b(the )?(first|1st)( one| option| time)?\b|(^|\s)(الاول|الأول|الخيار الاول|الخيار الأول)(\s|$)/i, 0],
  [/\b(the )?(second|2nd)( one| option| time)?\b|(^|\s)(الثاني|الخيار الثاني)(\s|$)/i, 1],
  [/\b(the )?(third|3rd)( one| option| time)?\b|(^|\s)(الثالث|الخيار الثالث)(\s|$)/i, 2]
];
function pickSlot(text, slots) {
  const t = text.trim().replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632)).toLowerCase();
  const num = /^(?:option|no\.?|number|رقم|خيار)?\s*([1-9])\s*[.)!]?\s*$/i.exec(t) ?? /^([1-9])\b/.exec(t);
  if (num) return slots[Number(num[1]) - 1];
  if (t.length <= 40) {
    for (const [rx, i] of ORDINALS) if (rx.test(t)) return slots[i];
  }
  const onDay = slots.filter((s) => namesDay(t, s));
  return onDay.length === 1 ? onDay[0] : void 0;
}
var WEEKDAYS = [
  /\bsun(day)?\b|الأحد|الاحد/,
  /\bmon(day)?\b|الإثنين|الاثنين/,
  /\btue(s|sday)?\b|الثلاثاء/,
  /\bwed(nesday)?\b|الأربعاء|الاربعاء/,
  /\bthu(rs|rsday)?\b|الخميس/,
  /\bfri(day)?\b|الجمعة/,
  /\bsat(urday)?\b|السبت/
];
function namesDay(t, slot) {
  const d = new Date(Date.parse(slot.start) + UAE_OFFSET_MS);
  const time = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(t);
  if (time) {
    let h = Number(time[1] ?? time[4]);
    const m = Number(time[2] ?? time[5] ?? 0);
    if (time[3] === "pm" && h < 12) h += 12;
    if (time[3] === "am" && h === 12) h = 0;
    if (h !== d.getUTCHours() || m !== d.getUTCMinutes()) return false;
  }
  if (WEEKDAYS[d.getUTCDay()].test(t)) return true;
  return new RegExp(`(^|\\D)${d.getUTCDate()}(st|nd|rd|th)?(?!\\d|\\s*(:|am|pm|\u0635|\u0645))`).test(t);
}
function mentionsDayOrTime(text) {
  const t = text.toLowerCase();
  return WEEKDAYS.some((rx) => rx.test(t)) || /\b(today|tomorrow|morning|afternoon|evening)\b|اليوم|غدا|غداً|بكرة|الصبح|صباح|مساء|العصر/.test(t) || /\b\d{1,2}(:\d{2})?\s*(am|pm)\b|\b\d{1,2}:\d{2}\b|\b\d{1,2}(st|nd|rd|th)\b/.test(t);
}
function asksForNow(text) {
  return /\b(right now|now|asap|immediately|straight away|right away)\b|الآن|الان|حالا|حالاً|الحين|فورا|فوراً|هلأ/i.test(text);
}
function instantSlot(s, lang, now = Date.now()) {
  const start = Math.ceil((now + 2 * 6e4) / 6e4) * 6e4;
  const minutes = Math.max(15, s.slotMinutes || 30);
  const uae = new Date(start + UAE_OFFSET_MS);
  const minute = uae.getUTCHours() * 60 + uae.getUTCMinutes();
  const inHours = s.bookingDays.includes(uae.getUTCDay()) && minute >= parseHm(s.bookingStart, 9 * 60) && minute + minutes <= parseHm(s.bookingEnd, 17 * 60);
  const time = new Intl.DateTimeFormat(lang === "AR" ? "ar-AE" : "en-GB", {
    timeZone: "Asia/Dubai",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(new Date(start));
  return {
    slot: {
      start: new Date(start).toISOString(),
      end: new Date(start + minutes * 6e4).toISOString(),
      label: lang === "AR" ? `\u0627\u0644\u0622\u0646 (${time})` : `now (${time})`
    },
    inHours
  };
}
function offerText(slots, lang) {
  const list = slots.map((s, i) => `${i + 1}. ${s.label}`).join("\n");
  return lang === "AR" ? `\u0647\u0630\u0647 \u0627\u0644\u0645\u0648\u0627\u0639\u064A\u062F \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0644\u0627\u062C\u062A\u0645\u0627\u0639\u0643 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 (\u0628\u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A):
${list}

\u064A\u0631\u062C\u0649 \u0627\u0644\u0631\u062F \u0628\u0631\u0642\u0645 \u0627\u0644\u0645\u0648\u0639\u062F \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u060C \u0623\u0648 \u0627\u0642\u062A\u0631\u0627\u062D \u0648\u0642\u062A \u0622\u062E\u0631.` : `Here are the available times for a meeting with our team (UAE time):
${list}

Please reply with the number that suits you, or suggest another time.`;
}
function confirmText(slot, joinUrl, lang, receptionist = "") {
  if (receptionist) {
    return lang === "AR" ? `\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u062C\u062A\u0645\u0627\u0639\u0643 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u064A\u0648\u0645 ${slot.label} (\u0628\u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A).
\u0631\u0627\u0628\u0637 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639 \u0639\u0628\u0631 Zoom:
${joinUrl}

${receptionist} \u0625\u0630\u0627 \u0627\u062D\u062A\u062C\u062A \u0625\u0644\u0649 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u0648\u0639\u062F\u060C \u064A\u0631\u062C\u0649 \u0625\u0639\u0644\u0627\u0645\u0646\u0627.` : `Your meeting with our team is confirmed for ${slot.label} (UAE time).
Zoom link:
${joinUrl}

${receptionist} If you need to change the time, just let us know.`;
  }
  return lang === "AR" ? `\u062A\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u062C\u062A\u0645\u0627\u0639\u0643 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u064A\u0648\u0645 ${slot.label} (\u0628\u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A).
\u0631\u0627\u0628\u0637 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639 \u0639\u0628\u0631 Zoom:
${joinUrl}

\u0633\u064A\u0646\u0636\u0645 \u0625\u0644\u064A\u0643 \u0623\u062D\u062F \u0623\u0639\u0636\u0627\u0621 \u0641\u0631\u064A\u0642\u0646\u0627 \u0641\u064A \u0627\u0644\u0645\u0648\u0639\u062F. \u0625\u0630\u0627 \u0627\u062D\u062A\u062C\u062A \u0625\u0644\u0649 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u0648\u0639\u062F\u060C \u064A\u0631\u062C\u0649 \u0625\u0639\u0644\u0627\u0645\u0646\u0627.` : `Your meeting with our team is confirmed for ${slot.label} (UAE time).
Zoom link:
${joinUrl}

A member of our team will join you at that time. If you need to change it, just let us know.`;
}

// server/http.ts
import { createHash as createHash2, timingSafeEqual } from "node:crypto";
function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}
function sendText(res, status, text) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.end(text);
}
function readRawBody(req, limit) {
  const parsed = req.body;
  if (parsed !== void 0 && (req.readableEnded || req.complete)) {
    const buf = Buffer.isBuffer(parsed) ? parsed : Buffer.from(typeof parsed === "string" ? parsed : JSON.stringify(parsed));
    if (buf.length > limit) return Promise.reject(new Error("too_large"));
    return Promise.resolve(buf);
  }
  return new Promise((resolve2, reject) => {
    let size = 0;
    const parts = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > limit) {
        reject(new Error("too_large"));
        req.destroy();
        return;
      }
      parts.push(chunk);
    });
    req.on("end", () => resolve2(Buffer.concat(parts)));
    req.on("error", reject);
  });
}
async function readJson(req, limit) {
  const raw = (await readRawBody(req, limit)).toString("utf8");
  return raw ? JSON.parse(raw) : {};
}
function safeEqual(a, b) {
  const ha = createHash2("sha256").update(a).digest();
  const hb = createHash2("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
function rateLimiter(max) {
  const hits = /* @__PURE__ */ new Map();
  return (key) => {
    const now = Date.now();
    const list = (hits.get(key) ?? []).filter((t) => now - t < 6e4);
    if (list.length >= max) {
      hits.set(key, list);
      return false;
    }
    list.push(now);
    hits.set(key, list);
    if (hits.size > 5e3) hits.clear();
    return true;
  };
}
function clientIp(req) {
  const fwd = req.headers["x-forwarded-for"];
  const first = Array.isArray(fwd) ? fwd[0] : fwd?.split(",")[0];
  return (first || req.socket?.remoteAddress || "unknown").trim();
}

// server/providers.ts
function buildRelevanceAuth(rawKey, projectId) {
  const k = rawKey.trim();
  if (!k) return "";
  return k.includes(":") ? k : `${projectId}:${k}`;
}
var relevanceBaseUrl = (region) => `https://api-${region}.stack.tryrelevance.com/latest`;
async function callOpenAi(cfg, model, messages) {
  const usedModel = model || cfg.openaiModel || "gpt-4o-mini";
  const r = await fetch(`${cfg.openaiBaseUrl}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${cfg.openaiKey}` },
    body: JSON.stringify({ model: usedModel, messages, temperature: 0.6 }),
    signal: AbortSignal.timeout(45e3)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(
      r.status === 401 ? "OpenAI rejected the key. Check OPENAI_API_KEY." : r.status === 429 ? "OpenAI quota or rate limit reached." : j.error?.message || `OpenAI returned an error (${r.status}).`
    );
  }
  return { reply: j.choices?.[0]?.message?.content ?? "", model: usedModel };
}
async function callGemini(cfg, model, messages) {
  const usedModel = model || "gemini-2.5-flash";
  const systemText = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  if (contents.length === 0) contents.push({ role: "user", parts: [{ text: "Hello" }] });
  const body = { contents, generationConfig: { temperature: 0.6 } };
  if (systemText) body.systemInstruction = { parts: [{ text: systemText }] };
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      usedModel
    )}:generateContent?key=${encodeURIComponent(cfg.geminiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45e3)
    }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    throw new Error(
      r.status === 400 || r.status === 403 ? j.error?.message || "Gemini rejected the key or model. Check GEMINI_API_KEY." : r.status === 429 ? "Gemini quota or rate limit reached." : j.error?.message || `Gemini returned an error (${r.status}).`
    );
  }
  const parts = j.candidates?.[0]?.content?.parts ?? [];
  return { reply: parts.map((p) => p.text ?? "").join("").trim(), model: usedModel };
}
async function callRelevance(cfg, agentId, messages) {
  if (!agentId) {
    throw new Error("Select or sync a Relevance AI agent first (Train AI \u2192 Send to Relevance AI).");
  }
  const auth = buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject);
  const base2 = relevanceBaseUrl(cfg.relevanceRegion);
  const lastUser = [...messages].reverse().find((m) => m.role === "user")?.content ?? "Hello";
  const triggerRes = await fetch(`${base2}/agents/trigger`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: auth },
    body: JSON.stringify({ agent_id: agentId, message: { role: "user", content: lastUser } }),
    signal: AbortSignal.timeout(45e3)
  });
  const tj = await triggerRes.json().catch(() => ({}));
  if (!triggerRes.ok) {
    throw new Error(
      tj.error || tj.message || `Relevance AI trigger failed (${triggerRes.status}). Check the key and agent ID.`
    );
  }
  if (tj.output?.answer) return { reply: tj.output.answer, model: agentId };
  const studioId = tj.job_info?.studio_id || agentId;
  const jobId = tj.job_info?.job_id;
  if (!jobId) return { reply: "", model: agentId };
  const deadline = Date.now() + 25e3;
  while (Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 1200));
    const pollRes = await fetch(
      `${base2}/studios/${encodeURIComponent(studioId)}/async_poll/${encodeURIComponent(jobId)}`,
      { headers: { Authorization: auth }, signal: AbortSignal.timeout(15e3) }
    );
    if (!pollRes.ok) continue;
    const pj = await pollRes.json().catch(() => ({}));
    const updates = pj.updates ?? [];
    for (let i = updates.length - 1; i >= 0; i--) {
      const o = updates[i].output;
      const ans = o?.output?.answer || o?.answer || o?.output?.message || o?.message;
      if (ans) return { reply: ans, model: agentId };
    }
    if (pj.type === "complete" || pj.type === "failed") break;
  }
  return { reply: "", model: agentId };
}
function providerReady(cfg, provider) {
  return provider === "gemini" ? Boolean(cfg.geminiKey) : provider === "relevance" ? Boolean(cfg.relevanceKey) : Boolean(cfg.openaiKey);
}
async function callProvider(cfg, provider, model, messages, agentId) {
  if (!providerReady(cfg, provider)) {
    const name = provider === "gemini" ? "GEMINI_API_KEY" : provider === "relevance" ? "RELEVANCE_API_KEY" : "OPENAI_API_KEY";
    throw new Error(`${name} is not set on the server.`);
  }
  if (provider === "relevance") {
    const r2 = await callRelevance(cfg, agentId || model, messages);
    return { ...r2, provider };
  }
  if (provider === "gemini") {
    const r2 = await callGemini(cfg, model, messages);
    return { ...r2, provider };
  }
  const r = await callOpenAi(cfg, model, messages);
  return { ...r, provider };
}

// server/whatsapp.ts
import { createHmac as createHmac4 } from "node:crypto";

// server/greenapi.ts
import { createHmac as createHmac3 } from "node:crypto";

// server/chatFiles.ts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join as join2 } from "node:path";

// server/imagekit.ts
import { createHmac as createHmac2 } from "node:crypto";
var imageKitReady = (c) => Boolean(c.imagekit.privateKey && c.imagekit.urlEndpoint);
var authHeader = (privateKey) => `Basic ${Buffer.from(`${privateKey}:`).toString("base64")}`;
var endpointOf = (url) => url.replace(/\/+$/, "");
async function checkImageKit(cfg) {
  const r = await fetch("https://api.imagekit.io/v1/files?limit=1", {
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    signal: AbortSignal.timeout(2e4)
  });
  if (r.status === 401 || r.status === 403) throw new Error("ImageKit rejected the private key.");
  if (!r.ok) throw new Error(`ImageKit check failed (${r.status}).`);
  return "ImageKit is connected. WhatsApp photos, videos and PDFs are saved there as private files.";
}
async function uploadImageKit(cfg, bytes, mime, name) {
  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(bytes)], { type: mime || "application/octet-stream" }), name);
  form.append("fileName", name);
  form.append("useUniqueFileName", "true");
  form.append("folder", "/almahy/chat-files");
  form.append("isPrivateFile", "true");
  const r = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    body: form,
    signal: AbortSignal.timeout(6e4)
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`ImageKit upload failed: ${text.slice(0, 160) || r.status}`);
  const body = JSON.parse(text);
  if (!body.fileId || !body.filePath) throw new Error("ImageKit upload did not return a file id.");
  return { fileId: body.fileId, filePath: body.filePath };
}
function signedUrl(cfg, filePath, expireSeconds = 300, query = "") {
  const endpoint = `${endpointOf(cfg.imagekit.urlEndpoint)}/`;
  const path = filePath.replace(/^\/+/, "") + (query ? `?${query}` : "");
  const expiry = Math.floor(Date.now() / 1e3) + expireSeconds;
  const signature = createHmac2("sha1", cfg.imagekit.privateKey).update(`${path}${expiry}`).digest("hex");
  return `${endpoint}${path}${query ? "&" : "?"}ik-t=${expiry}&ik-s=${signature}`;
}
async function downloadImageKit(cfg, filePath) {
  const r = await fetch(signedUrl(cfg, filePath), { signal: AbortSignal.timeout(6e4) });
  if (!r.ok) throw new Error(`ImageKit could not open that file (${r.status}).`);
  return Buffer.from(await r.arrayBuffer());
}
var STATE_FOLDER = "/almahy/state";
async function uploadStateFile(cfg, name, body) {
  const form = new FormData();
  form.append("file", new Blob([body], { type: "application/json" }), name);
  form.append("fileName", name);
  form.append("useUniqueFileName", "false");
  form.append("overwriteFile", "true");
  form.append("folder", STATE_FOLDER);
  form.append("isPrivateFile", "true");
  const r = await fetch("https://upload.imagekit.io/api/v1/files/upload", {
    method: "POST",
    headers: { Authorization: authHeader(cfg.imagekit.privateKey) },
    body: form,
    signal: AbortSignal.timeout(6e4)
  });
  if (!r.ok) {
    const text = await r.text();
    throw new Error(`ImageKit state upload failed: ${text.slice(0, 160) || r.status}`);
  }
}
async function downloadStateFile(cfg, name) {
  const fresh = `v=${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const r = await fetch(signedUrl(cfg, `${STATE_FOLDER}/${name}`, 300, fresh), {
    cache: "no-store",
    signal: AbortSignal.timeout(3e4)
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`ImageKit could not open the dashboard file (${r.status}).`);
  return r.text();
}

// server/chatFiles.ts
var MAX_CHAT_FILE = 20 * 1024 * 1024;
var KINDS = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "image/gif": "image",
  "video/mp4": "video",
  "video/3gpp": "video",
  "video/quicktime": "video",
  "application/pdf": "pdf"
};
function chatFileKind(mime, name = "") {
  const clean = mime.split(";")[0].trim().toLowerCase();
  if (KINDS[clean]) return KINDS[clean];
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "webp", "gif"].includes(ext)) return "image";
  if (["mp4", "3gp", "mov"].includes(ext)) return "video";
  if (ext === "pdf") return "pdf";
  return null;
}
function safeFileName(name) {
  const base2 = name.replace(/[/\\?%*:|"<>]/g, " ").replace(/\s+/g, " ").trim();
  return (base2 || "file").slice(0, 80);
}
var idOk = (id) => /^f-[a-z0-9]+$/.test(id);
async function saveChatFile(dir, bytes, mime, name, cfg) {
  if (!bytes.length) throw new Error("That file is empty.");
  if (bytes.length > MAX_CHAT_FILE) throw new Error("That file is larger than 20 MB.");
  const kind = chatFileKind(mime, name);
  if (!kind) throw new Error("Send a photo, a video (MP4) or a PDF.");
  const id = `f-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
  const folder = join2(dir, "chat-files");
  await mkdir(folder, { recursive: true });
  const media = {
    id,
    kind,
    name: safeFileName(name),
    mime: mime.split(";")[0].trim().toLowerCase() || (kind === "pdf" ? "application/pdf" : "application/octet-stream"),
    size: bytes.length
  };
  await writeFile(join2(folder, `${id}.bin`), bytes);
  if (cfg && imageKitReady(cfg)) {
    const uploaded = await uploadImageKit(cfg, bytes, media.mime, media.name);
    media.imagekitFileId = uploaded.fileId;
    media.imagekitPath = uploaded.filePath;
  }
  await writeFile(join2(folder, `${id}.json`), JSON.stringify(media));
  return media;
}
async function readChatFile(dir, id, cfg, remote) {
  if (!idOk(id)) return null;
  try {
    const media = JSON.parse(await readFile(join2(dir, "chat-files", `${id}.json`), "utf8"));
    const bytes = await readFile(join2(dir, "chat-files", `${id}.bin`));
    return { media, bytes };
  } catch {
    const media = remote?.id === id ? remote : null;
    if (!media?.imagekitPath || !cfg || !imageKitReady(cfg)) return null;
    try {
      const bytes = await downloadImageKit(cfg, media.imagekitPath);
      return { media, bytes };
    } catch {
      return null;
    }
  }
}

// server/greenapi.ts
var GREEN_LINE = "greenapi";
var greenReady = (c) => Boolean(c.greenApi.idInstance && c.greenApi.token);
var chatIdOf = (to) => to.includes("@") ? to : `${to.replace(/[^\d]/g, "")}@c.us`;
async function green(cfg, method, opts = {}) {
  const { apiUrl, idInstance, token } = cfg.greenApi;
  const r = await fetch(`${apiUrl}/waInstance${idInstance}/${method}/${token}${opts.suffix ?? ""}`, {
    method: opts.http ?? (opts.body ? "POST" : "GET"),
    headers: opts.body ? { "Content-Type": "application/json" } : void 0,
    body: opts.body ? JSON.stringify(opts.body) : void 0,
    signal: AbortSignal.timeout(opts.timeoutMs ?? 2e4)
  });
  const text = await r.text();
  if (!r.ok) {
    const hint = r.status === 401 || r.status === 403 ? " Check the instance ID and API token." : r.status === 466 ? " The Green API plan limit was reached for this month." : "";
    throw new Error(`Green API ${method}: ${text.slice(0, 160) || `error ${r.status}`}.${hint}`);
  }
  return text ? JSON.parse(text) : null;
}
var LIMITS = { perChatHour: 100, newChatsHour: 30, totalHour: 100 };
var GREEN_PER_CHAT_HOUR = LIMITS.perChatHour;
var g = globalThis;
var sentLog = () => g.__almahyGreenSent ??= [];
var sentIds = () => g.__almahyGreenSentIds ??= /* @__PURE__ */ new Set();
function greenAllow(to) {
  const log = sentLog();
  const hourAgo = Date.now() - 36e5;
  while (log.length && log[0].at < hourAgo) log.shift();
  const chat = chatIdOf(to);
  if (log.length >= LIMITS.totalHour) return `the safety limit of ${LIMITS.totalHour} automatic replies per hour was reached`;
  if (log.filter((s) => s.chat === chat).length >= LIMITS.perChatHour) {
    return `this chat got ${LIMITS.perChatHour} automatic replies in the last hour (possibly an automated sender)`;
  }
  const chats = new Set(log.map((s) => s.chat));
  if (!chats.has(chat) && chats.size >= LIMITS.newChatsHour) {
    return `the safety limit of ${LIMITS.newChatsHour} chats per hour was reached`;
  }
  return "";
}
async function greenSend(cfg, to, text) {
  const r = await green(cfg, "sendMessage", { body: { chatId: chatIdOf(to), message: text.slice(0, 4e3) } });
  sentLog().push({ chat: chatIdOf(to), at: Date.now() });
  if (r?.idMessage) {
    const ids = sentIds();
    ids.add(r.idMessage);
    if (ids.size > 2e3) ids.delete(ids.values().next().value);
  }
}
async function greenSendFile(cfg, to, file2) {
  const { apiUrl, idInstance, token } = cfg.greenApi;
  const form = new FormData();
  form.set("chatId", chatIdOf(to));
  form.set("fileName", safeFileName(file2.name));
  form.set("file", new Blob([new Uint8Array(file2.bytes)], { type: file2.mime }), safeFileName(file2.name));
  if (file2.caption?.trim()) form.set("caption", file2.caption.trim().slice(0, 1e3));
  const r = await fetch(`${apiUrl}/waInstance${idInstance}/sendFileByUpload/${token}`, {
    method: "POST",
    body: form,
    signal: AbortSignal.timeout(6e4)
  });
  const text = await r.text();
  if (!r.ok) throw new Error(`Green API sendFileByUpload: ${text.slice(0, 160) || `error ${r.status}`}.`);
  const j = text ? JSON.parse(text) : null;
  sentLog().push({ chat: chatIdOf(to), at: Date.now() });
  if (j?.idMessage) {
    const ids = sentIds();
    ids.add(j.idMessage);
    if (ids.size > 2e3) ids.delete(ids.values().next().value);
  }
}
async function greenDownload(cfg, chatId, messageId, downloadUrl) {
  let url = downloadUrl ?? "";
  if (!url) {
    const got = await green(cfg, "downloadFile", {
      body: { chatId: chatIdOf(chatId), idMessage: messageId }
    });
    url = got?.downloadUrl ?? "";
  }
  if (!url) throw new Error("WhatsApp did not give a download link for that file.");
  const r = await fetch(url, { signal: AbortSignal.timeout(6e4) });
  if (!r.ok) throw new Error(`Could not download the WhatsApp file (${r.status}).`);
  const bytes = Buffer.from(await r.arrayBuffer());
  if (bytes.length > MAX_CHAT_FILE) throw new Error("That file is larger than 20 MB.");
  return bytes;
}
async function greenRead(cfg, from, messageId) {
  await green(cfg, "readChat", { body: { chatId: chatIdOf(from), idMessage: messageId } });
}
async function greenState(cfg) {
  const s = await green(cfg, "getStateInstance");
  let phone = "";
  if (s?.stateInstance === "authorized") {
    const st = await green(cfg, "getSettings").catch(() => null);
    phone = (st?.wid ?? "").replace(/@.*$/, "");
  }
  return { state: s?.stateInstance ?? "unknown", phone };
}
var GREEN_WEBHOOK_PATH = "/webhook/greenapi";
function greenWebhookToken(cfg) {
  return createHmac3("sha256", cfg.greenApi.token).update(`almahy-webhook:${cfg.greenApi.idInstance}`).digest("hex");
}
async function setGreenWebhook(cfg, origin, force = false) {
  const webhookUrl2 = `${origin.replace(/\/+$/, "")}${GREEN_WEBHOOK_PATH}`;
  const webhookUrlToken = `Bearer ${greenWebhookToken(cfg)}`;
  if (!force) {
    const s = await green(cfg, "getSettings");
    const sameToken = !s?.webhookUrlToken || s.webhookUrlToken.endsWith(greenWebhookToken(cfg));
    if (s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH) && sameToken && s?.incomingWebhook === "yes") return;
  }
  await green(cfg, "setSettings", { body: { webhookUrl: webhookUrl2, webhookUrlToken, incomingWebhook: "yes" } });
}
async function prepare(cfg) {
  const s = await green(cfg, "getSettings");
  g.__almahyGreenMe = (s?.wid ?? "").replace(/@.*$/, "");
  if (s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH)) return false;
  if (!s?.webhookUrl && s?.incomingWebhook === "yes") return true;
  await green(cfg, "setSettings", { body: { webhookUrl: "", incomingWebhook: "yes" } });
  return true;
}
async function liveWebhookOn(cfg) {
  const s = await green(cfg, "getSettings");
  return Boolean(s?.webhookUrl?.endsWith(GREEN_WEBHOOK_PATH));
}
var MAX_AGE_SEC = 15 * 60;
function fromGreenWebhook(cfg, payload) {
  const body = payload;
  if (!body || typeof body !== "object") return null;
  const instance = body.instanceData?.idInstance;
  if (instance !== void 0 && String(instance) !== cfg.greenApi.idInstance) return null;
  const wid = body.instanceData?.wid;
  if (wid) g.__almahyGreenMe = wid.replace(/@.*$/, "");
  return toIncoming({ receiptId: 0, body });
}
function toIncoming(n) {
  const b = n.body;
  if (b?.typeWebhook !== "incomingMessageReceived" || !b.idMessage) return null;
  const chatId = b.senderData?.chatId ?? "";
  const group = chatId.endsWith("@g.us");
  if (!group && !chatId.endsWith("@c.us")) return null;
  if (b.timestamp && Date.now() / 1e3 - b.timestamp > MAX_AGE_SEC) return null;
  const d = b.messageData ?? {};
  if ((d.extendedTextMessageData?.forwardingScore ?? 0) >= 5) return null;
  const type = d.typeMessage ?? "unknown";
  let text = (type === "textMessage" ? d.textMessageData?.textMessage : type === "extendedTextMessage" || type === "quotedMessage" ? d.extendedTextMessageData?.text : d.fileMessageData?.caption) ?? "";
  const sender2 = b.senderData?.senderContactName || b.senderData?.senderName || "";
  if (group) {
    const me = g.__almahyGreenMe ?? "";
    const quoted = d.quotedMessage ?? d.extendedTextMessageData ?? {};
    const addressed = me && text.includes(`@${me}`) || /almahy|المحي|المهي/i.test(text) || quoted.stanzaId && sentIds().has(quoted.stanzaId) || me && quoted.participant === `${me}@c.us`;
    if (!addressed) return null;
    if (me) text = text.split(`@${me}`).join("");
  }
  const fileData = d.fileMessageData;
  const fileName = safeFileName(fileData?.fileName || (type === "imageMessage" ? "photo.jpg" : type === "videoMessage" ? "video.mp4" : "file"));
  const mime = fileData?.mimeType || (type === "imageMessage" ? "image/jpeg" : type === "videoMessage" ? "video/mp4" : "");
  const kind = type === "imageMessage" || type === "videoMessage" || type === "documentMessage" ? chatFileKind(mime, fileName) : null;
  return {
    lineId: GREEN_LINE,
    lineDisplay: "WhatsApp",
    from: group ? chatId : chatId.replace(/@c\.us$/, ""),
    name: group ? `${sender2 || "Member"} (${b.senderData?.chatName || "group"})` : sender2,
    messageId: b.idMessage,
    type: type === "textMessage" || type === "extendedTextMessage" || type === "quotedMessage" ? "text" : type,
    text: text.trim(),
    file: kind ? { name: fileName, mime: mime || (kind === "pdf" ? "application/pdf" : kind === "video" ? "video/mp4" : "image/jpeg"), kind, downloadUrl: fileData?.downloadUrl } : void 0
  };
}
var sleep2 = (ms) => new Promise((r) => setTimeout(r, ms));
var QUIET_MS = 0;
function merge(msgs) {
  const last = msgs[msgs.length - 1];
  const texts = msgs.map((m) => m.text).filter(Boolean);
  return { ...last, type: texts.length ? "text" : last.type, text: texts.join("\n") };
}
function startGreenListener(getCfg, onMessage, log) {
  const gen = g.__almahyGreenGen = (g.__almahyGreenGen ?? 0) + 1;
  let prepared = "";
  let checkedAt = 0;
  let lastError = "";
  const waiting = /* @__PURE__ */ new Map();
  const queue = (msg) => {
    if (QUIET_MS <= 0) {
      onMessage(msg).catch((e) => log("error", `Could not process a WhatsApp message: ${e.message}`));
      return;
    }
    const w = waiting.get(msg.from) ?? { msgs: [], timer: void 0 };
    clearTimeout(w.timer);
    w.msgs.push(msg);
    w.timer = setTimeout(() => {
      waiting.delete(msg.from);
      onMessage(merge(w.msgs)).catch((e) => log("error", `Could not process a WhatsApp message: ${e.message}`));
    }, QUIET_MS);
    waiting.set(msg.from, w);
  };
  const deliver = (msg) => {
    if (msg.file) {
      onMessage(msg).catch((e) => log("error", `Could not process a WhatsApp file: ${e.message}`));
      return;
    }
    queue(msg);
  };
  void (async () => {
    while (g.__almahyGreenGen === gen) {
      const cfg = getCfg();
      if (!greenReady(cfg)) {
        prepared = "";
        await sleep2(5e3);
        continue;
      }
      const account = `${cfg.greenApi.apiUrl}|${cfg.greenApi.idInstance}`;
      try {
        if (prepared !== account) {
          if (!await prepare(cfg)) {
            const note = "WhatsApp messages are answered by the live website.";
            if (lastError !== note) log("info", note);
            lastError = note;
            await sleep2(6e4);
            continue;
          }
          prepared = account;
          checkedAt = Date.now();
          log("info", "Green API connected: new WhatsApp messages are answered as they arrive.");
        } else if (Date.now() - checkedAt > 6e4) {
          checkedAt = Date.now();
          if (await liveWebhookOn(cfg).catch(() => false)) {
            prepared = "";
            continue;
          }
        }
        const n = await green(cfg, "receiveNotification", {
          suffix: "?receiveTimeout=20",
          timeoutMs: 3e4
        });
        lastError = "";
        if (!n) continue;
        const msg = toIncoming(n);
        if (msg) deliver(msg);
        await green(cfg, "deleteNotification", { http: "DELETE", suffix: `/${n.receiptId}` });
        if (g.__almahyGreenGen !== gen) return;
      } catch (e) {
        const text = e.message;
        if (text.includes("error 408")) {
          await sleep2(2e3);
          continue;
        }
        if (text !== lastError) log("warning", text);
        lastError = text;
        await sleep2(5e3);
      }
    }
  })();
}

// server/whatsapp.ts
var lineReady = (cfg, lineId) => lineId === GREEN_LINE ? greenReady(cfg) : Boolean(cfg.whatsapp.token);
function verifySignature(cfg, raw, header) {
  if (!cfg.whatsapp.appSecret || !header) return false;
  const expected = "sha256=" + createHmac4("sha256", cfg.whatsapp.appSecret).update(raw).digest("hex");
  return safeEqual(expected, header);
}
function parseWebhook(body) {
  const out = [];
  for (const entry of body.entry ?? []) {
    for (const change of entry.changes ?? []) {
      const v = change.value;
      if (!v?.messages?.length) continue;
      const lineId = v.metadata?.phone_number_id ?? "";
      const lineDisplay = v.metadata?.display_phone_number ?? "";
      for (const m of v.messages) {
        if (!m.id || !m.from) continue;
        const contact = v.contacts?.find((c) => c.wa_id === m.from) ?? v.contacts?.[0];
        const media = m.image ?? m.video ?? m.document;
        const text = m.text?.body ?? media?.caption ?? m.button?.text ?? m.interactive?.button_reply?.title ?? m.interactive?.list_reply?.title ?? "";
        const fileName = safeFileName(m.document?.filename || (m.image ? "photo.jpg" : m.video ? "video.mp4" : "file"));
        const mime = media?.mime_type ?? "";
        const kind = media?.id ? chatFileKind(mime, fileName) : null;
        out.push({
          lineId,
          lineDisplay,
          from: m.from,
          name: contact?.profile?.name ?? "",
          messageId: m.id,
          type: m.type ?? "unknown",
          text: text.trim(),
          file: kind && media?.id ? { name: fileName, mime, kind, mediaId: media.id } : void 0
        });
      }
    }
  }
  return out;
}
async function graphPost(cfg, lineId, payload) {
  const r = await fetch(
    `https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(lineId)}/messages`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.whatsapp.token}`
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(2e4)
    }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = j.error?.code;
    const hint = code === 131047 ? " (more than 24 hours since this person last wrote: an approved message template is required)" : code === 190 ? " (the WhatsApp token is invalid or expired)" : "";
    throw new Error(`${j.error?.message || `WhatsApp error ${r.status}`}${hint}`);
  }
}
async function sendFile(cfg, lineId, to, file2) {
  if (lineId === GREEN_LINE) return greenSendFile(cfg, to, file2);
  const kind = chatFileKind(file2.mime, file2.name);
  if (!kind) throw new Error("Send a photo, a video (MP4) or a PDF.");
  const form = new FormData();
  form.set("messaging_product", "whatsapp");
  form.set("type", file2.mime);
  form.set("file", new Blob([new Uint8Array(file2.bytes)], { type: file2.mime }), safeFileName(file2.name));
  const up = await fetch(`https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(lineId)}/media`, {
    method: "POST",
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    body: form,
    signal: AbortSignal.timeout(6e4)
  });
  const uploaded = await up.json().catch(() => ({}));
  if (!up.ok || !uploaded.id) throw new Error(uploaded.error?.message || `WhatsApp could not upload that file (${up.status}).`);
  const payload = kind === "image" ? { type: "image", image: { id: uploaded.id, caption: file2.caption?.slice(0, 1e3) } } : kind === "video" ? { type: "video", video: { id: uploaded.id, caption: file2.caption?.slice(0, 1e3) } } : { type: "document", document: { id: uploaded.id, caption: file2.caption?.slice(0, 1e3), filename: safeFileName(file2.name) } };
  await graphPost(cfg, lineId, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    ...payload
  });
}
async function downloadIncoming(cfg, msg) {
  if (!msg.file) throw new Error("That message has no file.");
  if (msg.lineId === GREEN_LINE) return greenDownload(cfg, msg.from, msg.messageId, msg.file.downloadUrl);
  if (!msg.file.mediaId) throw new Error("WhatsApp did not give a file id.");
  const meta = await fetch(`https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(msg.file.mediaId)}`, {
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    signal: AbortSignal.timeout(2e4)
  });
  const info = await meta.json().catch(() => ({}));
  if (!meta.ok || !info.url) throw new Error(info.error?.message || "Could not find that WhatsApp file.");
  const file2 = await fetch(info.url, {
    headers: { Authorization: `Bearer ${cfg.whatsapp.token}` },
    signal: AbortSignal.timeout(6e4)
  });
  if (!file2.ok) throw new Error(`Could not download the WhatsApp file (${file2.status}).`);
  const bytes = Buffer.from(await file2.arrayBuffer());
  if (bytes.length > MAX_CHAT_FILE) throw new Error("That file is larger than 20 MB.");
  return bytes;
}
async function sendText2(cfg, lineId, to, text) {
  if (lineId === GREEN_LINE) return greenSend(cfg, to, text);
  await graphPost(cfg, lineId, {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to,
    type: "text",
    text: { body: text.slice(0, 4e3), preview_url: true }
  });
}
async function lineInfo(cfg, lineId) {
  const r = await fetch(
    `https://graph.facebook.com/${cfg.whatsapp.apiVersion}/${encodeURIComponent(
      lineId
    )}?fields=display_phone_number,verified_name,quality_rating`,
    { headers: { Authorization: `Bearer ${cfg.whatsapp.token}` }, signal: AbortSignal.timeout(15e3) }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error?.message || `WhatsApp error ${r.status}`);
  return { number: j.display_phone_number ?? "", name: j.verified_name ?? "" };
}
async function markRead(cfg, lineId, messageId, from = "") {
  if (lineId === GREEN_LINE) return greenRead(cfg, from, messageId);
  await graphPost(cfg, lineId, {
    messaging_product: "whatsapp",
    status: "read",
    message_id: messageId
  });
}
async function notifyStaff(cfg, lineId, staffPhone, client, summary2) {
  const to = staffPhone.replace(/[^\d]/g, "");
  if (!to) throw new Error("No staff WhatsApp number set for this line.");
  if (cfg.whatsapp.staffTemplate && lineId !== GREEN_LINE) {
    await graphPost(cfg, lineId, {
      messaging_product: "whatsapp",
      to,
      type: "template",
      template: {
        name: cfg.whatsapp.staffTemplate,
        language: { code: cfg.whatsapp.staffTemplateLang },
        components: [
          {
            type: "body",
            parameters: [
              { type: "text", text: client.slice(0, 60) },
              { type: "text", text: summary2.replace(/\s+/g, " ").slice(0, 900) }
            ]
          }
        ]
      }
    });
    return;
  }
  await sendText2(cfg, lineId, to, `Almahy AI \xB7 ${client}
${summary2}`);
}

// server/meetingPlanner.ts
var MEETING_LINE = "meeting";
var str = (v, max) => typeof v === "string" ? v.trim().slice(0, max) : "";
function cleanPhone(v) {
  let d = typeof v === "string" ? v.replace(/\D/g, "") : "";
  if (d.startsWith("00")) d = d.slice(2);
  if (/^05\d{8}$/.test(d)) d = `971${d.slice(1)}`;
  return d.length >= 8 && d.length <= 15 ? d : "";
}
var uaeInputMs = (v) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? Date.parse(`${v}:00+04:00`) : NaN;
function cleanDraft(raw, data) {
  const r = raw && typeof raw === "object" ? raw : {};
  const start = str(r.start, 16).replace(" ", "T");
  const minutes = Math.round(Number(r.minutes));
  const staffId = str(r.staffId, 100);
  return {
    convId: str(r.convId, 200),
    clientName: str(r.clientName, 80),
    clientPhone: cleanPhone(r.clientPhone),
    title: str(r.title, 150),
    agenda: str(r.agenda, 2e3),
    notes: str(r.notes, 2e3),
    start: Number.isFinite(uaeInputMs(start)) ? start : "",
    minutes: minutes >= 10 && minutes <= 240 ? minutes : Math.max(15, data.settings.slotMinutes || 30),
    staffId: data.whatsappRoutes.some((x) => x.enabled && x.id === staffId) ? staffId : "",
    lang: r.lang === "AR" ? "AR" : "EN"
  };
}
var meetingClients = (all) => all.filter((c) => !c.test && !c.clientPhone.includes("@")).sort((a, b) => Date.parse(b.lastAt) - Date.parse(a.lastAt));
var about = (c) => (c.caseDetails || c.messages.filter((m) => m.from === "client" && !m.text.startsWith("[")).slice(-4).map((m) => m.text).join(" / ")).replace(/\s+/g, " ").slice(0, 300);
function findClient(text, clients) {
  const digits2 = text.replace(/[\s+()-]/g, "");
  const byPhone = clients.find((c) => c.clientPhone.length >= 8 && digits2.includes(c.clientPhone.slice(-9)));
  if (byPhone) return byPhone;
  const words = new Set(text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean));
  const hits = clients.filter(
    (c) => c.clientName.toLowerCase().split(/[^\p{L}\p{N}]+/u).some((w) => w.length >= 3 && words.has(w))
  );
  return hits.length === 1 ? hits[0] : void 0;
}
function fallback(text, prev, clients) {
  const d = { ...prev };
  const c = findClient(text, clients);
  if (c) {
    d.convId = c.id;
    d.clientName = c.clientName;
    d.clientPhone = c.clientPhone;
    d.lang = c.lang;
  } else {
    const phone = cleanPhone(/\+?\d[\d\s-]{7,16}\d/.exec(text)?.[0]);
    if (phone) d.clientPhone = phone;
    const name = /\b(?:with|for|client)\s+((?:[A-Z][\p{L}'-]+)(?:\s+[A-Z][\p{L}'-]+)?)/u.exec(text)?.[1];
    if (name && !d.clientName) d.clientName = name;
  }
  const now = Date.now();
  const t = text.toLowerCase();
  const time = /\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b|\b(\d{1,2}):(\d{2})\b/.exec(t);
  if (time) {
    let h = Number(time[1] ?? time[4]);
    const m = Number(time[2] ?? time[5] ?? 0);
    if (time[3] === "pm" && h < 12) h += 12;
    if (time[3] === "am" && h === 12) h = 0;
    const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
    const today = new Date(now + 4 * 36e5).getUTCDay();
    const named = days.findIndex((x) => t.includes(x));
    let ahead = /tomorrow|غدا|بكرة/.test(t) ? 1 : named >= 0 ? (named - today + 7) % 7 : 0;
    let day = uaeLocalIso(now + ahead * 864e5).slice(0, 10);
    const hm = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
    if (uaeInputMs(`${day}T${hm}`) < now) {
      ahead += named >= 0 ? 7 : 1;
      day = uaeLocalIso(now + ahead * 864e5).slice(0, 10);
    }
    d.start = `${day}T${hm}`;
  } else if (/\b(now|right now|asap)\b/.test(t)) {
    d.start = uaeLocalIso(now + 5 * 6e4).slice(0, 16);
  }
  const len = /\b(\d{2,3})\s*(min|mins|minutes)\b/.exec(t);
  if (len) d.minutes = Number(len[1]);
  d.agenda = d.agenda ? `${d.agenda}
${text}` : text;
  return d;
}
async function draftMeeting(cfg, data, all, text, previous) {
  const s = data.settings;
  const clients = meetingClients(all).slice(0, 150);
  const prev = cleanDraft(previous, data);
  const staff = data.whatsappRoutes.filter((r) => r.enabled);
  const provider = s.aiProvider === "gemini" && providerReady(cfg, "gemini") ? "gemini" : providerReady(cfg, "openai") ? "openai" : providerReady(cfg, "gemini") ? "gemini" : null;
  let draft;
  let message = "";
  let usedAi = false;
  if (provider) {
    const now = Date.now();
    const weekday = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", weekday: "long" }).format(now);
    const system = [
      `You help staff of ${s.firmName} set up a Zoom meeting between a client and the firm's team.`,
      `Read the staff member's request, even with spelling mistakes, and fill in the meeting details.`,
      `Right now in the UAE it is ${weekday} ${uaeLocalIso(now).slice(0, 16)} (YYYY-MM-DDTHH:mm).`,
      `Office hours are ${s.bookingStart} to ${s.bookingEnd} UAE time.`,
      ``,
      `EXISTING CLIENTS (id | name | phone | language | what they told us):`,
      ...clients.map((c) => `${c.id} | ${c.clientName || "unnamed"} | ${c.clientPhone || "no phone"} | ${c.lang} | ${about(c)}`),
      ``,
      `TEAM (id | name | role | cases):`,
      ...staff.map((r) => `${r.id} | ${r.staffName} | ${r.staffRole} | ${r.caseTypes}`),
      ``,
      previous ? `CURRENT DRAFT (keep every field the new request does not change):
${JSON.stringify(prev)}` : "",
      ``,
      `Reply with ONLY a JSON object with these keys:`,
      `convId: the id of the matching existing client, or "" for a new client. Only match when the name or number clearly refers to that client.`,
      `clientName: the client's name.`,
      `clientPhone: WhatsApp number with country code, digits only, or "".`,
      `title: a short meeting title.`,
      `agenda: what the meeting will cover, one point per line. Use only what staff said or what the client told us.`,
      `notes: background about the client that the team should know, or "".`,
      `start: UAE time as YYYY-MM-DDTHH:mm, or "" if no day or time was mentioned. "now" means 5 minutes from now. If only a day is given, use ${s.bookingStart}.`,
      `minutes: length in minutes, ${prev.minutes} if not mentioned.`,
      `staffId: the id of the team member staff named, or the best fit for the matter, or "".`,
      `lang: "AR" or "EN", the client's language.`,
      `message: one or two short sentences to the staff member saying what you prepared and asking for anything missing (client, time or agenda). This is only a draft: say "I've prepared" and never say the meeting was created, booked or scheduled. If several clients could match, list them and ask which one.`,
      `Never invent a client, a phone number or facts about a case.`
    ].join("\n");
    try {
      const model = provider === "gemini" ? s.geminiModel || "gemini-2.5-flash" : s.aiModel || "gpt-4o-mini";
      const res = await callProvider(cfg, provider, model, [
        { role: "system", content: system },
        { role: "user", content: text }
      ]);
      const json = /\{[\s\S]*\}/.exec(res.reply)?.[0];
      if (!json) throw new Error("The AI did not return meeting details.");
      const parsed = JSON.parse(json);
      const given = Object.fromEntries(Object.entries(parsed).filter(([, v]) => v !== null && v !== void 0));
      draft = cleanDraft({ ...prev, ...given }, data);
      message = str(parsed.message, 500);
      usedAi = true;
    } catch {
      draft = cleanDraft(fallback(text, prev, clients), data);
    }
  } else {
    draft = cleanDraft(fallback(text, prev, clients), data);
  }
  let client = clients.find((c) => c.id === draft.convId);
  if (client && draft.clientPhone && client.clientPhone && draft.clientPhone !== client.clientPhone) client = void 0;
  if (!client && draft.clientPhone) client = clients.find((c) => c.clientPhone === draft.clientPhone);
  if (!client && !draft.clientName && !draft.clientPhone) client = findClient(text, clients);
  draft.convId = client?.id ?? "";
  if (client) {
    draft.clientName = client.clientName || draft.clientName;
    draft.clientPhone = client.clientPhone || draft.clientPhone;
    if (!previous) draft.lang = client.lang;
    if (!draft.notes) draft.notes = about(client);
    if (!draft.staffId) draft.staffId = staff.find((r) => r.staffName === client.staffName)?.id ?? "";
  }
  if (!draft.staffId && staff.length === 1) draft.staffId = staff[0].id;
  if (!draft.title && draft.clientName) draft.title = `Meeting with ${draft.clientName}`;
  if (draft.start && uaeInputMs(draft.start) < Date.now() - 6e4) {
    draft.start = "";
    message = `${message} That time has already passed, so please pick a new one.`.trim();
  }
  if (!usedAi) {
    const missing = [!draft.clientName && "the client", !draft.start && "the date and time"].filter(Boolean);
    message = `I filled in what I could${provider ? " because the AI was unavailable" : ""}. ${missing.length ? `Please add ${missing.join(" and ")}.` : "Check the details below."}`;
  }
  return { draft, message: message || "Here is the meeting I prepared. Check the details and create it." };
}

// server/google.ts
import { createSign } from "node:crypto";
var cached = null;
var b64url = (s) => Buffer.from(s).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
async function accessToken(cfg) {
  const now = Math.floor(Date.now() / 1e3);
  if (cached && cached.email === cfg.google.clientEmail && cached.exp - 60 > now) return cached.token;
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(
    JSON.stringify({
      iss: cfg.google.clientEmail,
      scope: "https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      iat: now,
      exp: now + 3600
    })
  );
  const signer = createSign("RSA-SHA256");
  signer.update(`${header}.${claims}`);
  const signature = b64url(signer.sign(cfg.google.privateKey));
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: `${header}.${claims}.${signature}`
    }),
    signal: AbortSignal.timeout(15e3)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    throw new Error(
      `Google sign-in failed: ${j.error_description || r.status}. Paste the full JSON key file of the service account again.`
    );
  }
  cached = { token: j.access_token, exp: now + (j.expires_in ?? 3600), email: cfg.google.clientEmail };
  return j.access_token;
}
async function busyTimes(cfg, calendarId, from, to) {
  const token = await accessToken(cfg);
  const r = await fetch("https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify({
      timeMin: from.toISOString(),
      timeMax: to.toISOString(),
      timeZone: "Asia/Dubai",
      items: [{ id: calendarId }]
    }),
    signal: AbortSignal.timeout(15e3)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Google Calendar: ${j.error?.message || r.status}`);
  const cal = j.calendars?.[calendarId];
  if (cal?.errors?.length) {
    throw new Error(
      `Google Calendar cannot read "${calendarId}" (${cal.errors[0].reason}). Share it with ${cfg.google.clientEmail}.`
    );
  }
  return (cal?.busy ?? []).map((b) => ({ start: Date.parse(b.start), end: Date.parse(b.end) }));
}
async function createEvent(cfg, calendarId, ev) {
  const token = await accessToken(cfg);
  const r = await fetch(
    `https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        summary: ev.summary,
        description: ev.description,
        location: ev.location,
        start: { dateTime: ev.start, timeZone: "Asia/Dubai" },
        end: { dateTime: ev.end, timeZone: "Asia/Dubai" },
        reminders: { useDefault: true }
      }),
      signal: AbortSignal.timeout(15e3)
    }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Google Calendar: ${j.error?.message || r.status}`);
  return j.htmlLink ?? "";
}

// server/sheets.ts
var BASE = "https://sheets.googleapis.com/v4/spreadsheets";
var TABS = {
  conversations: {
    title: "Conversations",
    headers: [
      "Updated (UAE)",
      "Client",
      "WhatsApp number",
      "Line",
      "Lawyer",
      "Status",
      "Handled by",
      "Language",
      "Last client message",
      "Last reply",
      "Messages",
      "Conversation ID"
    ]
  },
  bookings: {
    title: "Bookings",
    headers: [
      "Booked at (UAE)",
      "Client",
      "WhatsApp number",
      "Lawyer",
      "Meeting time (UAE)",
      "Minutes",
      "Zoom link",
      "Line"
    ]
  },
  cases: {
    title: "Cases",
    headers: [
      "WhatsApp number",
      "Client",
      "Case reference",
      "Case type",
      "Status",
      "Next step",
      "Next hearing",
      "Lawyer",
      "Note for client"
    ]
  },
  training: {
    title: "Training",
    headers: ["Question", "Answer", "Language (EN/AR)", "Category", "Other ways to ask (separate with |)"]
  }
};
var ID_COL = "L";
var sheetReady = (cfg) => googleReady(cfg) && Boolean(cfg.google.sheetId);
var uaeTime = (d = /* @__PURE__ */ new Date()) => d.toLocaleString("en-GB", {
  timeZone: "Asia/Dubai",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit"
});
var digits = (s) => s.replace(/\D/g, "");
var samePhone = (a, b) => {
  const x = digits(a);
  const y = digits(b);
  return x.length >= 7 && y.length >= 7 && x.slice(-9) === y.slice(-9);
};
async function gs(cfg, path, init = {}) {
  const token = await accessToken(cfg);
  const r = await fetch(`${BASE}/${encodeURIComponent(cfg.google.sheetId)}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers ?? {} },
    signal: AbortSignal.timeout(2e4)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j.error?.message || `error ${r.status}`;
    const hint = /has not been used|is disabled/i.test(msg) ? " Enable the Google Sheets API in your Google Cloud project." : r.status === 403 ? ` Share the sheet with ${cfg.google.clientEmail} as Editor.` : r.status === 404 ? " Check the sheet link." : "";
    throw new Error(`Google Sheets: ${msg}.${hint}`);
  }
  return j;
}
var range = (tab, a1) => encodeURIComponent(`'${tab}'!${a1}`);
async function readRange(cfg, tab, a1) {
  const j = await gs(cfg, `/values/${range(tab, a1)}`);
  return j.values ?? [];
}
async function setupSheet(cfg) {
  const meta = await gs(
    cfg,
    "?fields=properties.title,sheets.properties(title,sheetId)"
  );
  const have = new Set((meta.sheets ?? []).map((s) => s.properties.title));
  const missing = Object.values(TABS).filter((t) => !have.has(t.title));
  const created = [];
  if (missing.length) {
    const add = await gs(cfg, ":batchUpdate", {
      method: "POST",
      body: JSON.stringify({
        requests: missing.map((t) => ({
          addSheet: { properties: { title: t.title, gridProperties: { frozenRowCount: 1 } } }
        }))
      })
    });
    const ids = (add.replies ?? []).map((r) => r.addSheet?.properties.sheetId).filter((x) => x !== void 0);
    await gs(cfg, ":batchUpdate", {
      method: "POST",
      body: JSON.stringify({
        requests: ids.map((sheetId) => ({
          repeatCell: {
            range: { sheetId, startRowIndex: 0, endRowIndex: 1 },
            cell: {
              userEnteredFormat: {
                textFormat: { bold: true, foregroundColor: { red: 1, green: 1, blue: 1 } },
                backgroundColor: { red: 0.11, green: 0.25, blue: 0.45 }
              }
            },
            fields: "userEnteredFormat(textFormat,backgroundColor)"
          }
        }))
      })
    });
    created.push(...missing.map((t) => t.title));
  }
  for (const t of Object.values(TABS)) {
    const head = await readRange(cfg, t.title, "1:1");
    if (!head[0]?.some((c) => c.trim())) {
      await gs(cfg, `/values/${range(t.title, "A1")}?valueInputOption=RAW`, {
        method: "PUT",
        body: JSON.stringify({ values: [t.headers] })
      });
    }
  }
  return { title: meta.properties?.title ?? "Spreadsheet", created };
}
var SAMPLE_ROWS = {
  conversations: [
    ["20/12/2026, 10:12", "Sample: Ahmed Khan", "+971500000001", "Litigation & Court Cases Line", "Adv. Tariq Al-Mansoori", "AI handling", "AI", "EN", "When is my next hearing?", "Your next hearing is on 15 January 2027 at 10:00.", "4", "sample-1"],
    ["21/12/2026, 16:40", "Sample: Fatima Al Ali", "+971500000002", "Corporate, Contracts & POA Line", "Adv. Layla Hassan", "Needs attention", "Staff", "AR", "\u0623\u062D\u062A\u0627\u062C \u062A\u0648\u0643\u064A\u0644 \u0639\u0627\u0645 \u0628\u0634\u0643\u0644 \u0639\u0627\u062C\u0644", "\u0634\u0643\u0631\u0627\u064B \u0644\u062A\u0648\u0627\u0635\u0644\u0643. \u062A\u0645 \u0625\u0628\u0644\u0627\u063A \u0627\u0644\u0645\u062D\u0627\u0645\u064A\u0629 \u0648\u0633\u062A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0642\u0631\u064A\u0628\u0627\u064B.", "3", "sample-2"],
    ["22/12/2026, 09:05", "Sample: Rahul Menon", "+971500000003", "Main Reception & New Consultations", "Sara Al-Suwaidi", "Meeting booked", "AI", "EN", "2", "Your consultation is booked for Wed 23 Dec, 11:00 am (UAE).", "6", "sample-3"]
  ],
  bookings: [
    ["22/12/2026, 09:05", "Sample: Rahul Menon", "+971500000003", "Sara Al-Suwaidi", "Wed 23 Dec, 11:00 am", "30", "https://zoom.us/j/0000000001", "Main Reception & New Consultations"],
    ["22/12/2026, 11:30", "Sample: Ahmed Khan", "+971500000001", "Adv. Tariq Al-Mansoori", "Thu 24 Dec, 2:30 pm", "30", "https://zoom.us/j/0000000002", "Litigation & Court Cases Line"],
    ["22/12/2026, 13:15", "Sample: Fatima Al Ali", "+971500000002", "Adv. Layla Hassan", "Mon 28 Dec, 10:00 am", "45", "https://zoom.us/j/0000000003", "Corporate, Contracts & POA Line"]
  ],
  cases: [
    ["+971 50 000 0000", "Sample: Test client", "SAMPLE-001", "Rental dispute", "Filed with the Rental Dispute Centre", "Waiting for the first session date", "15 January 2027, 10:00", "Adv. Tariq Al-Mansoori", "Please keep the original tenancy contract ready."],
    ["+971 50 000 0001", "Sample: Ahmed Khan", "SAMPLE-002", "Labour claim", "Under review by the Labour Court", "Submitting the salary statements", "20 January 2027, 09:30", "Adv. Tariq Al-Mansoori", ""],
    ["+971 50 000 0002", "Sample: Fatima Al Ali", "SAMPLE-003", "\u062A\u0648\u0643\u064A\u0644 \u0639\u0627\u0645", "\u062C\u0627\u0647\u0632 \u0644\u0644\u062A\u0648\u0642\u064A\u0639", "\u0627\u0644\u062D\u0636\u0648\u0631 \u0625\u0644\u0649 \u0627\u0644\u0643\u0627\u062A\u0628 \u0627\u0644\u0639\u062F\u0644", "", "Adv. Layla Hassan", "\u064A\u0631\u062C\u0649 \u0625\u062D\u0636\u0627\u0631 \u0627\u0644\u0647\u0648\u064A\u0629 \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A\u064A\u0629 \u0627\u0644\u0623\u0635\u0644\u064A\u0629."]
  ],
  training: [
    ["What documents do I need for a rental dispute?", "Usually the tenancy contract (Ejari), rent receipts or cheque copies, any notices exchanged with the landlord, and your Emirates ID. Your lawyer will confirm anything else your case needs.", "EN", "Real estate", "rent case papers | documents for landlord dispute"],
    ["\u0647\u0644 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u062A\u0627\u0628\u0639\u0629 \u0642\u0636\u064A\u062A\u064A \u0639\u0628\u0631 \u0648\u0627\u062A\u0633\u0627\u0628\u061F", "\u0646\u0639\u0645\u060C \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0633\u0624\u0627\u0644 \u0639\u0646 \u062D\u0627\u0644\u0629 \u0642\u0636\u064A\u062A\u0643 \u0647\u0646\u0627 \u0641\u064A \u0623\u064A \u0648\u0642\u062A\u060C \u0648\u0633\u0646\u0631\u0633\u0644 \u0644\u0643 \u0622\u062E\u0631 \u0627\u0644\u0645\u0633\u062A\u062C\u062F\u0627\u062A \u0648\u0645\u0648\u0639\u062F \u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629.", "AR", "General", "\u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0642\u0636\u064A\u0629 | \u062D\u0627\u0644\u0629 \u0627\u0644\u0642\u0636\u064A\u0629 \u0648\u0627\u062A\u0633\u0627\u0628"],
    ["Do you handle labour cases?", "Yes. We handle labour matters such as unpaid salary, end-of-service gratuity and unfair dismissal. Book a consultation and a lawyer will review your situation.", "EN", "Labour", "labor case | salary not paid | gratuity claim"]
  ]
};
async function addSampleRows(cfg) {
  await setupSheet(cfg);
  const added = [];
  const skipped = [];
  for (const [key, rows] of Object.entries(SAMPLE_ROWS)) {
    const tab = TABS[key].title;
    const existing = await readRange(cfg, tab, "A2:Z2000");
    const marker = key === "training" ? rows[0][0] : rows[0][key === "cases" ? 2 : key === "bookings" ? 6 : 11];
    if (existing.some((r) => r.includes(marker))) {
      skipped.push(tab);
      continue;
    }
    await gs(cfg, `/values/${range(tab, "A1")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`, {
      method: "POST",
      body: JSON.stringify({ values: rows })
    });
    added.push(tab);
  }
  caseCache = null;
  return { added, skipped };
}
var SheetWriter = class {
  constructor(onError) {
    this.onError = onError;
  }
  chain = Promise.resolve();
  rows = /* @__PURE__ */ new Map();
  loaded = false;
  ready = null;
  timers = /* @__PURE__ */ new Map();
  run(fn) {
    this.chain = this.chain.then(fn).catch((e) => {
      this.ready = null;
      this.onError(e.message);
    });
  }
  ensure(cfg) {
    if (!this.ready) this.ready = setupSheet(cfg);
    return this.ready;
  }
  async loadRows(cfg) {
    const ids = await readRange(cfg, TABS.conversations.title, `${ID_COL}2:${ID_COL}`);
    this.rows.clear();
    ids.forEach((r, i) => r[0] && this.rows.set(r[0], i + 2));
    this.loaded = true;
  }
  async upsert(cfg, id, values) {
    const tab = TABS.conversations.title;
    if (!this.loaded) await this.loadRows(cfg);
    let row = this.rows.get(id);
    if (row) {
      const cell = await readRange(cfg, tab, `${ID_COL}${row}`);
      if (cell[0]?.[0] !== id) {
        await this.loadRows(cfg);
        row = this.rows.get(id);
      }
    }
    if (row) {
      await gs(cfg, `/values/${range(tab, `A${row}:${ID_COL}${row}`)}?valueInputOption=RAW`, {
        method: "PUT",
        body: JSON.stringify({ values: [values] })
      });
    } else {
      const j = await gs(
        cfg,
        `/values/${range(tab, "A1")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        { method: "POST", body: JSON.stringify({ values: [values] }) }
      );
      const m = j.updates?.updatedRange?.match(/![A-Z]+(\d+)/);
      if (m) this.rows.set(id, Number(m[1]));
    }
  }
  logConversation(cfg, conv) {
    if (!sheetReady(cfg) || conv.test) return;
    const prev = this.timers.get(conv.id);
    if (prev) clearTimeout(prev);
    const lastClient = [...conv.messages].reverse().find((m) => m.from === "client");
    const lastReply = [...conv.messages].reverse().find((m) => m.from === "ai" || m.from === "staff");
    const status = { ai: "AI handling", needs_staff: "Needs attention", staff: "Staff", booked: "Meeting booked" }[conv.status];
    const values = [
      uaeTime(new Date(conv.lastAt)),
      conv.clientName,
      `+${conv.clientPhone}`,
      conv.lineLabel,
      conv.staffName,
      status,
      conv.mode === "ai" ? "AI" : "Staff",
      conv.lang,
      (lastClient?.text ?? "").slice(0, 500),
      (lastReply?.text ?? "").slice(0, 500),
      String(conv.messages.filter((m) => m.from !== "system").length),
      conv.id
    ];
    this.timers.set(
      conv.id,
      setTimeout(() => {
        this.timers.delete(conv.id);
        this.run(async () => {
          await this.ensure(cfg);
          await this.upsert(cfg, conv.id, values);
        });
      }, 4e3)
    );
  }
  logBooking(cfg, conv, slotLabel2, minutes, joinUrl) {
    if (!sheetReady(cfg) || conv.test) return;
    const values = [
      uaeTime(),
      conv.clientName,
      `+${conv.clientPhone}`,
      conv.staffName,
      slotLabel2,
      String(minutes),
      joinUrl,
      conv.lineLabel
    ];
    this.run(async () => {
      await this.ensure(cfg);
      await gs(
        cfg,
        `/values/${range(TABS.bookings.title, "A1")}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
        { method: "POST", body: JSON.stringify({ values: [values] }) }
      );
    });
  }
};
function columnFinder(header) {
  const h = header.map((x) => x.toLowerCase());
  return (...words) => h.findIndex((x) => words.some((w) => x.includes(w)));
}
var caseCache = null;
async function findCases(cfg, phone) {
  if (!sheetReady(cfg)) return [];
  const key = cfg.google.sheetId;
  if (!caseCache || caseCache.key !== key || Date.now() - caseCache.at > 6e4) {
    caseCache = { key, at: Date.now(), rows: await readRange(cfg, TABS.cases.title, "A1:Z2000") };
  }
  const [header = [], ...rows] = caseCache.rows;
  const col = columnFinder(header);
  const c = {
    phone: col("whatsapp", "phone", "mobile", "\u0631\u0642\u0645", "\u0647\u0627\u062A\u0641"),
    client: col("client", "name", "\u0627\u0644\u0639\u0645\u064A\u0644", "\u0627\u0644\u0627\u0633\u0645"),
    reference: col("reference", "ref", "case no", "\u0631\u0642\u0645 \u0627\u0644\u0642\u0636\u064A\u0629"),
    type: col("type", "\u0646\u0648\u0639"),
    status: col("status", "\u0627\u0644\u062D\u0627\u0644\u0629"),
    nextStep: col("next step", "\u0627\u0644\u062E\u0637\u0648\u0629"),
    nextHearing: col("hearing", "\u0627\u0644\u062C\u0644\u0633\u0629"),
    lawyer: col("lawyer", "\u0627\u0644\u0645\u062D\u0627\u0645\u064A"),
    note: col("note", "\u0645\u0644\u0627\u062D\u0638")
  };
  if (c.phone < 0) return [];
  const get = (r, i) => i >= 0 ? (r[i] ?? "").trim() : "";
  return rows.filter((r) => samePhone(get(r, c.phone), phone)).map((r) => ({
    client: get(r, c.client),
    reference: get(r, c.reference),
    type: get(r, c.type),
    status: get(r, c.status),
    nextStep: get(r, c.nextStep),
    nextHearing: get(r, c.nextHearing),
    lawyer: get(r, c.lawyer),
    note: get(r, c.note)
  })).filter((x) => x.status || x.nextStep || x.nextHearing || x.note);
}
async function readTrainingRows(cfg) {
  const [header = [], ...rows] = await readRange(cfg, TABS.training.title, "A1:Z2000");
  const col = columnFinder(header);
  const q = col("question", "\u0633\u0624\u0627\u0644");
  const a = col("answer", "\u062C\u0648\u0627\u0628", "\u0625\u062C\u0627\u0628\u0629", "\u0627\u062C\u0627\u0628\u0629");
  const l = col("language", "lang", "\u0627\u0644\u0644\u063A\u0629");
  const cat = col("category", "\u0627\u0644\u062A\u0635\u0646\u064A\u0641");
  const al = col("other", "alias", "phrasing");
  if (q < 0 || a < 0) throw new Error('The Training tab needs "Question" and "Answer" columns.');
  return rows.map((r) => {
    const question = (r[q] ?? "").trim();
    const answer = (r[a] ?? "").trim();
    const langCell = (l >= 0 ? r[l] ?? "" : "").trim().toUpperCase();
    const lang = langCell.startsWith("AR") || !langCell && /[\u0600-\u06FF]/.test(answer) ? "AR" : "EN";
    return {
      question,
      answer,
      lang,
      category: (cat >= 0 ? r[cat] ?? "" : "").trim() || "General",
      aliases: (al >= 0 ? r[al] ?? "" : "").split(/\||\n/).map((x) => x.trim()).filter(Boolean)
    };
  }).filter((x) => x.question && x.answer);
}

// server/zoom.ts
var cached2 = null;
async function accessToken2(cfg) {
  const now = Date.now();
  const who = `${cfg.zoom.accountId}:${cfg.zoom.clientId}:${cfg.zoom.clientSecret.slice(-6)}`;
  if (cached2 && cached2.who === who && cached2.exp - 6e4 > now) return cached2.token;
  const basic = Buffer.from(`${cfg.zoom.clientId}:${cfg.zoom.clientSecret}`).toString("base64");
  const r = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(
      cfg.zoom.accountId
    )}`,
    { method: "POST", headers: { Authorization: `Basic ${basic}` }, signal: AbortSignal.timeout(15e3) }
  );
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    const reason = j.reason || j.error || String(r.status);
    const hint = /client/i.test(reason) ? " Check the Client ID and Client Secret." : /account/i.test(reason) ? " Check the Account ID." : /activ/i.test(reason) ? " Activate the app in the Zoom App Marketplace." : "";
    throw new Error(`Zoom sign-in failed: ${reason}.${hint}`);
  }
  cached2 = { token: j.access_token, exp: now + (j.expires_in ?? 3600) * 1e3, who };
  return j.access_token;
}
async function zoomFetch(cfg, path, init = {}) {
  const token = await accessToken2(cfg);
  const r = await fetch(`https://api.zoom.us/v2${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers ?? {} },
    signal: AbortSignal.timeout(15e3)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const hint = j.code === 4711 || j.code === 4700 ? " The Zoom app is missing a scope: add it under Scopes, then click Activate again." : j.code === 1001 ? " Set the host to the email of a licensed user in your Zoom account." : "";
    throw Object.assign(new Error(`Zoom: ${String(j.message || r.status).replace(/\.$/, "")}.${hint}`), { code: j.code, status: r.status });
  }
  return j;
}
async function checkZoom(cfg) {
  await accessToken2(cfg);
  return `${await checkHost(cfg)} ${await checkSummaries(cfg)}`;
}
async function checkSummaries(cfg) {
  try {
    await zoomFetch(cfg, `/meetings/${encodeURIComponent("AAAAAAAAAAAAAAAAAAAAAA==")}/meeting_summary`);
    return "AI meeting summaries: ready.";
  } catch (e) {
    const { code, status } = e;
    if (code === 4711) return "AI meeting summaries: add the scope meeting:read:summary:admin to the Zoom app, then Activate.";
    if (code === 200) return "AI meeting summaries: need a paid Zoom plan (Pro or higher).";
    if (status === 404 || status === 400) return "AI meeting summaries: ready.";
    return `AI meeting summaries: ${e.message}`;
  }
}
async function checkHost(cfg) {
  try {
    const u = await zoomFetch(cfg, `/users/${encodeURIComponent(cfg.zoom.userId)}`);
    const name = [u.first_name, u.last_name].filter(Boolean).join(" ");
    const plan = u.type === 1 ? " (Basic plan: meetings are limited to 40 minutes)" : "";
    return `Signed in. Meetings will be hosted by ${name ? `${name} <${u.email}>` : u.email}${plan}.`;
  } catch (e) {
    if (e.code === 4711) {
      return "Signed in. (Add the scope user:read:user:admin if you also want the host checked here.)";
    }
    throw e;
  }
}
async function createMeeting(cfg, topic, localStart, minutes, openRoom = false, agenda = "") {
  const create = (aiSummary2) => zoomFetch(cfg, `/users/${encodeURIComponent(cfg.zoom.userId)}/meetings`, {
    method: "POST",
    body: JSON.stringify({
      topic: topic.slice(0, 190),
      ...agenda ? { agenda: agenda.slice(0, 2e3) } : {},
      type: 2,
      start_time: localStart,
      timezone: "Asia/Dubai",
      duration: minutes,
      settings: {
        ...openRoom ? { join_before_host: true, jbh_time: 0, waiting_room: false, mute_upon_entry: false } : { join_before_host: false, waiting_room: true, mute_upon_entry: true },
        // AI Companion writes the summary for the host; it needs a paid Zoom plan.
        ...aiSummary2 ? { auto_start_meeting_summary: true, who_will_receive_summary: 1 } : {}
      }
    })
  });
  let aiSummary = true;
  let j;
  try {
    j = await create(true);
  } catch (e) {
    if (![200, 3e3].includes(e.code ?? 0)) throw e;
    aiSummary = false;
    j = await create(false);
  }
  if (!j.join_url) throw new Error("Zoom did not return a meeting link.");
  return { joinUrl: j.join_url, startUrl: j.start_url ?? "", id: String(j.id ?? ""), uuid: j.uuid ?? "", aiSummary };
}
var notFound = (e) => e.status === 404;
async function summaryOf(cfg, uuid) {
  const id = uuid.startsWith("/") || uuid.includes("//") ? encodeURIComponent(encodeURIComponent(uuid)) : encodeURIComponent(uuid);
  try {
    const s = await zoomFetch(cfg, `/meetings/${id}/meeting_summary`);
    const text = s.summary_content?.trim() || [s.summary_overview, ...(s.next_steps ?? []).map((n) => `- ${n}`)].filter(Boolean).join("\n").trim();
    return text ? { text, docUrl: s.summary_doc_url } : null;
  } catch (e) {
    if (notFound(e)) return null;
    throw e;
  }
}
async function meetingSummary(cfg, meetingId, uuid) {
  if (uuid) {
    const s = await summaryOf(cfg, uuid);
    if (s) return s;
  }
  let past;
  try {
    past = await zoomFetch(cfg, `/past_meetings/${encodeURIComponent(meetingId)}/instances`);
  } catch (e) {
    if (notFound(e) || uuid && e.code === 4711) return null;
    throw e;
  }
  const latestFirst = [...past.meetings ?? []].sort((a, b) => (b.start_time ?? "").localeCompare(a.start_time ?? ""));
  for (const p of latestFirst) {
    if (p.uuid === uuid) continue;
    const s = await summaryOf(cfg, p.uuid);
    if (s) return s;
  }
  return null;
}

// src/training/store.ts
var import_react = __toESM(require_react(), 1);

// src/training/language.ts
var AR_DIACRITICS = /[\u064B-\u065F\u0670\u0640]/g;
function normalizeText(s) {
  return s.toLowerCase().replace(AR_DIACRITICS, "").replace(/[إأآ]/g, "\u0627").replace(/ى/g, "\u064A").replace(/ؤ/g, "\u0648").replace(/ئ/g, "\u064A").replace(/ة/g, "\u0647");
}
var STOP = /* @__PURE__ */ new Set([
  // English
  "the",
  "a",
  "an",
  "is",
  "are",
  "was",
  "be",
  "to",
  "of",
  "and",
  "or",
  "for",
  "in",
  "on",
  "at",
  "my",
  "me",
  "i",
  "you",
  "your",
  "we",
  "our",
  "can",
  "could",
  "would",
  "how",
  "what",
  "when",
  "do",
  "does",
  "did",
  "it",
  "this",
  "that",
  "with",
  "about",
  "please",
  "hi",
  "hello",
  "hey",
  "there",
  "here",
  "help",
  "helping",
  "assist",
  "assistance",
  "support",
  "need",
  "want",
  "would",
  "will",
  "shall",
  "should",
  "may",
  "might",
  "have",
  "has",
  "had",
  "am",
  "get",
  "got",
  "give",
  "tell",
  "know",
  "like",
  "some",
  "any",
  "more",
  "also",
  "just",
  "from",
  "by",
  "as",
  "if",
  "so",
  "but",
  "not",
  "no",
  "yes",
  "ok",
  "okay",
  "thanks",
  "thank",
  "who",
  "why",
  "which",
  "your",
  "yours",
  "us",
  "them",
  "they",
  "he",
  "she",
  "his",
  "her",
  "its",
  "im",
  "am",
  "pls",
  "plz",
  "kindly",
  "info",
  "information",
  "detail",
  "question",
  "query",
  "inquiry",
  "enquiry",
  "ask",
  "regarding",
  "related",
  "provide",
  "offer",
  "handle",
  "prepare",
  "matter",
  "thing",
  "something",
  "anything",
  "someone",
  "somebody",
  "anyone",
  "one",
  "than",
  "then",
  "now",
  "again",
  "really",
  "good",
  "fine",
  "sure",
  "maybe",
  "done",
  "sent",
  "send",
  "check",
  "see",
  "look",
  "sorry",
  "wait",
  "alright",
  "well",
  "much",
  "many",
  "very",
  "too",
  "into",
  "up",
  "out",
  "all",
  "other",
  "doe",
  "thi",
  "ha",
  "wa",
  "ye",
  "were",
  "been",
  "being",
  "its",
  "their",
  "those",
  "these",
  "take",
  "make",
  "let",
  "also",
  "really",
  "someone",
  "anyone",
  "always",
  "alway",
  "us",
  // Arabic
  "\u0641\u064A",
  "\u0645\u0646",
  "\u0639\u0644\u064A",
  "\u0627\u0644\u064A",
  "\u0639\u0646",
  "\u0647\u0644",
  "\u0645\u0627",
  "\u0647\u0648",
  "\u0647\u064A",
  "\u0627\u0646",
  "\u0627\u0648",
  "\u0645\u0639",
  "\u0647\u0630\u0627",
  "\u0647\u0630\u0647",
  "\u0643\u064A\u0641",
  "\u0645\u062A\u064A",
  "\u0645\u0627\u0630\u0627",
  "\u0644\u064A",
  "\u0627\u0646\u0627",
  "\u0644\u062F\u064A",
  "\u0627\u0631\u064A\u062F",
  "\u0627\u0628\u063A\u064A",
  "\u0627\u0628\u064A",
  "\u0648\u064A\u0646",
  "\u0634\u0648",
  "\u0627\u064A\u0634",
  "\u0644\u0648",
  "\u0645\u0633\u0627\u0639\u062F\u0647",
  "\u0633\u0627\u0639\u062F\u0646\u064A",
  "\u0633\u0627\u0639\u062F\u0648\u0646\u064A",
  "\u062A\u0633\u0627\u0639\u062F\u0646\u064A",
  "\u062A\u0633\u0627\u0639\u062F\u0648\u0646\u064A",
  "\u0645\u0633\u0627\u0639\u062F\u062A\u0643",
  "\u0645\u0633\u0627\u0639\u062F\u062A\u0643\u0645",
  "\u0627\u062D\u062A\u0627\u062C",
  "\u0645\u062D\u062A\u0627\u062C",
  "\u0645\u062D\u062A\u0627\u062C\u0647",
  "\u0645\u0645\u0643\u0646",
  "\u0639\u0646\u062F\u064A",
  "\u0639\u0646\u062F\u0643\u0645",
  "\u0646\u0639\u0645",
  "\u0644\u0627",
  "\u0634\u0643\u0631\u0627",
  "\u0645\u0631\u062D\u0628\u0627",
  "\u0627\u0647\u0644\u0627",
  "\u0647\u0644\u0627",
  "\u0627\u0646\u062A",
  "\u0627\u0646\u062A\u0645",
  "\u0644\u0643",
  "\u0644\u0643\u0645",
  "\u0645\u0639\u0643",
  "\u0645\u0639\u0643\u0645",
  "\u0645\u0646\u0643\u0645",
  "\u0645\u0646\u0643",
  "\u0634\u064A",
  "\u0634\u064A\u0621",
  "\u0633\u0648\u0627\u0644",
  "\u0633\u0624\u0627\u0644",
  "\u0627\u0633\u062A\u0641\u0633\u0627\u0631",
  "\u0645\u0639\u0644\u0648\u0645\u0627\u062A",
  "\u062A\u0641\u0627\u0635\u064A\u0644",
  "\u0645\u0645\u0643\u0646",
  "\u0627\u0642\u062F\u0631",
  "\u062A\u0642\u062F\u0631",
  "\u062A\u0642\u062F\u0631\u0648\u0646",
  "\u064A\u0645\u0643\u0646",
  "\u064A\u0645\u0643\u0646\u0646\u064A",
  "\u064A\u0645\u0643\u0646\u0643",
  "\u064A\u0645\u0643\u0646\u0643\u0645",
  "\u0627\u0628\u0627",
  "\u0648\u062F\u064A",
  "\u0628\u062F\u064A",
  "\u0627\u0639\u0631\u0641",
  "\u0627\u0628\u063A\u064A",
  "\u0627\u0628\u063A\u0627",
  "\u0639\u0646\u062F\u0646\u0627",
  "\u0644\u062F\u064A\u0643\u0645",
  "\u0644\u062F\u064A\u0643",
  "\u062A\u0645\u0627\u0645",
  "\u0628\u0643\u0631\u0647",
  "\u063A\u062F\u0627",
  // Arabic in Latin letters
  "ana",
  "enta",
  "enti",
  "ya",
  "shu",
  "esh",
  "eish",
  "lazem",
  "mumkin",
  "yalla",
  "habibi",
  "wallah",
  "samaht",
  "fadlak",
  "el",
  // Manglish (Malayalam in Latin letters)
  "aanu",
  "aano",
  "ennu",
  "ente",
  "njan",
  "njaan",
  "ningal",
  "venam",
  "venamo",
  "undo",
  "illa",
  "enthu",
  "enthanu",
  "enthaanu",
  "engane",
  "cheyyam",
  "cheyyan",
  "cheyyuka",
  "cheyyum",
  "oru",
  "onnu",
  "ee",
  "athu",
  "ivide",
  "evide",
  "sir",
  "madam",
  "und",
  "cheyyanam",
  "tharumo",
  "aayi",
  "enthellam",
  // Hindi / Urdu in Latin letters
  "kya",
  "hai",
  "hain",
  "kaise",
  "kab",
  "kahan",
  "chahiye",
  "mujhe",
  "mera",
  "meri",
  "aap",
  "karna",
  "karo",
  "kijiye",
  "batao",
  "bataiye",
  "bhai",
  "ka",
  "ki",
  "ke",
  "karwana"
]);
function stemToken(t) {
  if (/^(وال|بال|فال|كال)/.test(t) && t.length > 5) return t.slice(3);
  if (t.startsWith("\u0644\u0644") && t.length > 4) return t.slice(2);
  if (t.startsWith("\u0627\u0644") && t.length > 3) return t.slice(2);
  if (/^[a-z]+$/.test(t) && t.length > 3 && t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}
function splitStem(norm) {
  return norm.split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(stemToken);
}
function rawTokens(s) {
  return normalizeText(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean).filter((t) => !STOP.has(t)).map(stemToken).filter((t) => t.length >= 2 && !STOP.has(t));
}
function editDistance(a, b) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return dp[a.length];
}
var BUILT_IN = {
  invoice: [
    "invoice",
    "invoices",
    "bill",
    "billing",
    "receipt",
    "\u0641\u0627\u062A\u0648\u0631\u0629",
    "\u0641\u0648\u0627\u062A\u064A\u0631",
    "\u0641\u0627\u062A\u0648\u0631\u062A\u064A",
    "\u0627\u0646\u0641\u0648\u064A\u0633",
    "\u0627\u0646\u0641\u0648\u0627\u064A\u0633",
    "fatora",
    "fatoura",
    "fatoora",
    "fatura"
  ],
  pay: [
    "pay",
    "paid",
    "payment",
    "payments",
    "paying",
    "installment",
    "installments",
    "\u0627\u062F\u0641\u0639",
    "\u062F\u0641\u0639",
    "\u0627\u0644\u062F\u0641\u0639",
    "\u0627\u062F\u0641\u0639\u0647\u0627",
    "\u0627\u0633\u062F\u062F",
    "\u0633\u062F\u0627\u062F",
    "\u062A\u0633\u062F\u064A\u062F",
    "\u062F\u0641\u0639\u0629",
    "adfa3",
    "dafa3",
    "daf3",
    "tasdid",
    "sadad"
  ],
  money: [
    "money",
    "cash",
    "amount",
    "paisa",
    "paise",
    "kaasu",
    "kaashu",
    "\u0641\u0644\u0648\u0633",
    "\u0645\u0628\u0644\u063A",
    "\u0641\u0644\u0648\u0633\u064A",
    "flous",
    "floos",
    "fulus"
  ],
  cost: [
    "cost",
    "price",
    "prices",
    "fee",
    "fees",
    "charge",
    "charges",
    "rate",
    "rates",
    "quote",
    "quotation",
    "how much",
    "\u062A\u0643\u0644\u0641\u0629",
    "\u0633\u0639\u0631",
    "\u0627\u0633\u0639\u0627\u0631",
    "\u0631\u0633\u0648\u0645",
    "\u0627\u062A\u0639\u0627\u0628",
    "\u0643\u0645",
    "\u0628\u0643\u0645",
    "\u0643\u0645 \u0627\u0644\u0633\u0639\u0631",
    "sa3r",
    "so3r",
    "s3r",
    "rusoom",
    "rusum",
    "a3tab",
    "bkam",
    "bikam",
    "kitna",
    "kitne",
    "ethra",
    "ethre",
    "ettra"
  ],
  document: [
    "document",
    "documents",
    "doc",
    "docs",
    "paper",
    "papers",
    "paperwork",
    "attachment",
    "attachments",
    "\u0645\u0633\u062A\u0646\u062F",
    "\u0645\u0633\u062A\u0646\u062F\u0627\u062A",
    "\u0648\u062B\u064A\u0642\u0629",
    "\u0648\u062B\u0627\u0626\u0642",
    "\u0627\u0648\u0631\u0627\u0642",
    "\u0648\u0631\u0642\u0629",
    "\u0627\u0648\u0631\u0627\u0642\u064A",
    "\u062F\u0648\u0643\u064A\u0648\u0645\u0646\u062A",
    "\u062F\u0648\u0643\u0645\u0646\u062A",
    "\u062F\u0648\u0643\u064A\u0648\u0645\u0646\u062A\u0633",
    "mustanad",
    "mustanadat",
    "wathaiq",
    "wathiqa",
    "awraq",
    "awra2",
    "wara2",
    "rekha",
    "rekhakal",
    "kagaz",
    "kaghaz",
    "dastavez",
    "dastaveez"
  ],
  passport: [
    "passport",
    "passports",
    "\u062C\u0648\u0627\u0632",
    "\u062C\u0648\u0627\u0632 \u0633\u0641\u0631",
    "\u0628\u0627\u0633\u0628\u0648\u0631",
    "\u062C\u0648\u0627\u0632\u064A",
    "jawaz",
    "jawaz safar",
    "basbor",
    "pasbor",
    "pasport"
  ],
  emiratesid: [
    "emirates id",
    "id",
    "eid",
    "\u0647\u0648\u064A\u0629",
    "\u0647\u0648\u064A\u0629 \u0627\u0645\u0627\u0631\u0627\u062A\u064A\u0629",
    "\u0627\u0644\u0647\u0648\u064A\u0629",
    "\u0647\u0648\u064A\u062A\u064A",
    "hawiya",
    "huwiya",
    "houwiya",
    "hawiyya",
    "hawia"
  ],
  meeting: [
    "meeting",
    "meetings",
    "meet",
    "appointment",
    "appointments",
    "schedule",
    "scheduled",
    "slot",
    "slots",
    "call",
    "calls",
    "zoom",
    "call me",
    "can we meet",
    "we can meet",
    "meet next",
    "book me",
    "book a meeting",
    "book a call",
    "arrange a call",
    "set up a call",
    "\u0627\u062C\u062A\u0645\u0627\u0639",
    "\u0627\u062C\u062A\u0645\u0627\u0639\u0627\u062A",
    "\u0645\u0648\u0639\u062F",
    "\u0645\u0648\u0627\u0639\u064A\u062F",
    "\u0645\u064A\u062A\u0646\u062C",
    "\u0627\u0628\u0648\u064A\u0646\u062A\u0645\u0646\u062A",
    "\u0644\u0642\u0627\u0621",
    "\u0645\u0642\u0627\u0628\u0644\u0629",
    "\u0645\u0643\u0627\u0644\u0645\u0629",
    "\u0632\u0648\u0645",
    "ejtema3",
    "ijtima3",
    "ijtima",
    "maw3ed",
    "maw3id",
    "mawid",
    "mawed",
    "mo3ed",
    "mow3id",
    "liqa",
    "liqaa",
    "liqa2",
    "mukalama",
    "mulaqat",
    "mulaqaat",
    "milna"
  ],
  book: [
    "book",
    "booking",
    "reserve",
    "reservation",
    "\u062D\u062C\u0632",
    "\u0627\u062D\u062C\u0632",
    "\u062D\u062C\u0632\u064A",
    "hajz",
    "7ajz",
    "hajiz",
    "ihjiz"
  ],
  consultation: [
    "consultation",
    "consultations",
    "consult",
    "consulting",
    "advice",
    "advise",
    "opinion",
    "\u0627\u0633\u062A\u0634\u0627\u0631\u0629",
    "\u0627\u0633\u062A\u0634\u0627\u0631\u0627\u062A",
    "\u0645\u0634\u0648\u0631\u0629",
    "\u0646\u0635\u064A\u062D\u0629",
    "\u0631\u0627\u064A",
    "\u0631\u0627\u064A\u0643\u0645",
    "istishara",
    "estishara",
    "mashwara",
    "nasiha",
    "upadesham",
    "sallah"
  ],
  legal: [
    "legal",
    "law",
    "laws",
    "legally",
    "\u0642\u0627\u0646\u0648\u0646",
    "\u0642\u0627\u0646\u0648\u0646\u064A",
    "\u0642\u0627\u0646\u0648\u0646\u064A\u0629",
    "\u0642\u0627\u0646\u0648\u0646\u064A\u0627",
    "qanun",
    "qanoon",
    "qanuni",
    "qanooni"
  ],
  case: [
    "case",
    "cases",
    "kes",
    "kesu",
    "\u0642\u0636\u064A\u0629",
    "\u0642\u0636\u0627\u064A\u0627",
    "\u0642\u0636\u064A\u062A\u064A",
    "\u0643\u064A\u0633",
    "qadiya",
    "qadiyya",
    "kadiya",
    "qadia",
    "mukadma",
    "mukadama",
    "mamla"
  ],
  status: [
    "status",
    "update",
    "updates",
    "progress",
    "news",
    "latest",
    "follow up",
    "\u062D\u0627\u0644\u0629",
    "\u0648\u0636\u0639",
    "\u0645\u0633\u062A\u062C\u062F\u0627\u062A",
    "\u062A\u062D\u062F\u064A\u062B",
    "\u0633\u062A\u0627\u062A\u0633",
    "\u0627\u0628\u062F\u064A\u062A",
    "hala",
    "halat",
    "7ala",
    "7alat",
    "mustajadat",
    "enthayi",
    "enthaayi",
    "kya hua",
    "what happened"
  ],
  hearing: [
    "hearing",
    "hearings",
    "session",
    "court date",
    "\u062C\u0644\u0633\u0629",
    "\u062C\u0644\u0633\u0627\u062A",
    "\u0645\u0648\u0639\u062F \u0627\u0644\u062C\u0644\u0633\u0629",
    "jalsa",
    "jalsah",
    "tareekh",
    "tarikh"
  ],
  court: [
    "court",
    "courts",
    "tribunal",
    "\u0645\u062D\u0643\u0645\u0629",
    "mahkama",
    "mahkamah",
    "mahkame",
    "kodathi",
    "adalat",
    "adaalat"
  ],
  lawyer: [
    "lawyer",
    "lawyers",
    "advocate",
    "attorney",
    "solicitor",
    "counsel",
    "\u0645\u062D\u0627\u0645\u064A",
    "\u0645\u062D\u0627\u0645\u064A\u0646",
    "\u0645\u062D\u0627\u0645\u064A\u0629",
    "\u0648\u0643\u064A\u0644",
    "mohami",
    "muhami",
    "vakil",
    "wakeel",
    "wakil",
    "vakkeel"
  ],
  poa: [
    "poa",
    "power of attorney",
    "\u062A\u0648\u0643\u064A\u0644",
    "\u062A\u0648\u0643\u064A\u0644\u0627\u062A",
    "tawkeel",
    "tawkil",
    "tawkeal",
    "wakala"
  ],
  contract: [
    "contract",
    "contracts",
    "agreement",
    "agreements",
    "\u0639\u0642\u062F",
    "\u0639\u0642\u0648\u062F",
    "\u0627\u062A\u0641\u0627\u0642\u064A\u0629",
    "aqd",
    "3aqd",
    "a3qd",
    "3uqood"
  ],
  visa: [
    "visa",
    "visas",
    "residency",
    "residence",
    "\u0641\u064A\u0632\u0627",
    "\u0627\u0642\u0627\u0645\u0629",
    "\u062A\u0627\u0634\u064A\u0631\u0629",
    "iqama",
    "iqamah",
    "taasheera",
    "tashira",
    "fiza"
  ],
  urgent: [
    "urgent",
    "urgently",
    "asap",
    "emergency",
    "immediately",
    "\u0639\u0627\u062C\u0644",
    "\u0645\u0633\u062A\u0639\u062C\u0644",
    "\u0637\u0627\u0631\u0626",
    "\u0636\u0631\u0648\u0631\u064A",
    "3ajil",
    "3ajel",
    "3ajl",
    "mosta3jel",
    "musta3jil",
    "jaldi",
    "fauran",
    "udane"
  ],
  complaint: [
    "complaint",
    "complaints",
    "complain",
    "complaining",
    "grievance",
    "\u0634\u0643\u0648\u0649",
    "\u0634\u0643\u0627\u0648\u0649",
    "shakwa",
    "shakwaa",
    "shikayat",
    "shikayath",
    "paraathi",
    "parathi"
  ],
  refund: [
    "refund",
    "refunds",
    "refunded",
    "money back",
    "\u0627\u0633\u062A\u0631\u062F\u0627\u062F",
    "\u0627\u0633\u062A\u0631\u062C\u0627\u0639",
    "istirdad",
    "istirjaa",
    "paisa wapas",
    "wapas"
  ],
  lawsuit: ["sue", "suing", "sued", "lawsuit", "\u062F\u0639\u0648\u0649", "da3wa", "daawa"]
};
var ARABIZI_MARKERS = /* @__PURE__ */ new Set([
  "habibi",
  "habibti",
  "inshallah",
  "insha",
  "allah",
  "mashallah",
  "wallah",
  "yalla",
  "shukran",
  "afwan",
  "marhaba",
  "ahlan",
  "sahlan",
  "lazem",
  "mumkin",
  "shu",
  "esh",
  "eish",
  "kifak",
  "kifek",
  "keef",
  "kif",
  "tfaddal",
  "tafadal",
  "mashi",
  "tamam",
  "fatora",
  "fatoura",
  "mawid",
  "mawed",
  "jawaz",
  "hawiya",
  "qadiya",
  "mohami",
  "tawkeel",
  "istishara",
  "salam",
  "assalamu",
  "alaikum"
]);
var MANGLISH_MARKERS = /* @__PURE__ */ new Set([
  "aanu",
  "aano",
  "ente",
  "ningal",
  "njan",
  "njaan",
  "venam",
  "venamo",
  "undo",
  "illa",
  "enthu",
  "enthanu",
  "enthaanu",
  "engane",
  "evide",
  "ethra",
  "eppo",
  "eppol",
  "cheyyam",
  "cheyyan",
  "cheyyuka",
  "cheyyum",
  "ariyikkamo",
  "parayamo",
  "sheri",
  "nanni",
  "namaskaram",
  "ayyo",
  "ippo",
  "ippol",
  "innu",
  "naale",
  "enthayi",
  "enthaayi",
  "kesu",
  "vakkeel",
  "kodathi",
  "udane",
  "paraathi",
  "kaasu",
  "rekha",
  "rekhakal",
  "upadesham",
  "evideya",
  "entha",
  "tharumo",
  "enthellam",
  "cheyyanam",
  "kittiyilla",
  "kittumo",
  "ayakkanam",
  "aayi",
  "vaadaka",
  "sambalam"
]);
var HINGLISH_MARKERS = /* @__PURE__ */ new Set([
  "kya",
  "hai",
  "hain",
  "kaise",
  "kab",
  "kahan",
  "kitna",
  "kitne",
  "chahiye",
  "mujhe",
  "mera",
  "meri",
  "aap",
  "shukriya",
  "acha",
  "accha",
  "theek",
  "nahi",
  "karna",
  "karo",
  "kijiye",
  "batao",
  "bataiye",
  "bhai",
  "kagaz",
  "vakil",
  "mulaqat",
  "tareekh",
  "mamla",
  "paisa",
  "jaldi",
  "namaste",
  "karwana",
  "kholni",
  "bhejna",
  "mahine",
  "mili",
  "gaya",
  "raha",
  "hoga",
  "sambhalna"
]);
var knownWords = /* @__PURE__ */ new Set();
function setKnownWords(words) {
  knownWords = words;
}
function phraseText(s) {
  return normalizeText(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}
function addTerm(lex, term, concept) {
  const text = phraseText(term);
  if (!text) return;
  if (text.includes(" ")) {
    lex.phrases.push({ text, concept, parts: splitStem(text) });
  } else {
    const w = stemToken(text);
    if (!lex.words.has(w)) lex.words.set(w, concept);
  }
}
function buildLexicon(glossary = []) {
  const lex = {
    words: /* @__PURE__ */ new Map(),
    phrases: [],
    labels: /* @__PURE__ */ new Map(),
    signature: JSON.stringify(glossary.map((g2) => [g2.id, g2.terms]))
  };
  for (const [concept, terms] of Object.entries(BUILT_IN)) {
    lex.labels.set(`#${concept}`, concept);
    for (const t of terms) addTerm(lex, t, `#${concept}`);
  }
  lex.phrases.sort((a, b) => b.text.length - a.text.length);
  for (const g2 of glossary) {
    const terms = g2.terms.map((t) => t.trim()).filter(Boolean);
    if (terms.length === 0) continue;
    let concept = `#g:${g2.id}`;
    for (const t of terms) {
      const text = phraseText(t);
      const existing = text.includes(" ") ? lex.phrases.find((p) => p.text === text)?.concept : lex.words.get(stemToken(text));
      if (existing) {
        concept = existing;
        break;
      }
    }
    if (!lex.labels.has(concept)) lex.labels.set(concept, terms[0]);
    for (const t of terms) {
      const text = phraseText(t);
      if (text.includes(" ")) {
        lex.phrases.unshift({ text, concept, parts: splitStem(text) });
      } else {
        lex.words.set(stemToken(text), concept);
      }
    }
  }
  lex.phrases.sort((a, b) => b.text.length - a.text.length);
  return lex;
}
var cachedLexicon = null;
function getLexicon(glossary = []) {
  const sig = JSON.stringify(glossary.map((g2) => [g2.id, g2.terms]));
  if (!cachedLexicon || cachedLexicon.signature !== sig) cachedLexicon = buildLexicon(glossary);
  return cachedLexicon;
}
var REAL_WORDS = new Set(
  "contact content context connect correct collect confirm report service change client count small these think assistant extra language package resident updated office officer order owner person place policy point power process problem property ready reason receive record reply request result review right share start state still today tomorrow total travel until value visit where while write after agent agree allow answer apply around arrive attend before being better bring build business cancel cause child choose claim clear close company complete country course cover create decide delay during early email employee employer enough enter event every exact expect explain family father final first follow found friend future general going great group happen happy health house issue later learn leave letter level limit local located location manage manager market member message minute month morning mother never night notice number online opening option outside party people phone police possible present previous private project proof protect quick reach recent refer register remain remove renew rental repeat require required return salary school second section security since speak special staff statement street student subject suggest system taken taking tenant their think those three through together trade transfer trust trying understand using valid video waiting whether whose within without working wrong formation address account action actual actually already always application approval approve arrange available balance because become believe benefit between branch brother called calling cannot capital center centre certain certificate chance choice citizen citizenship civil closed coming commercial common condition confidential corporate credit crime criminal current customer damage decision degree depend difference different direct discuss dispute divorce doctor doing driver driving dubai either emirate employment english arabic estate evening everyone everything evidence example experience expert expire expired failed finance financial finish foreign formal forward founder fraud friday monday tuesday wednesday thursday saturday sunday government guarantee guidance guide having history holiday hospital hotel husband identity illegal income injury insurance international investment investor involved judge knowledge labour labor landlord license licence limited listen little living looking mainland management marriage married medical mention missing mistake mobile moment monthly moving myself national nationality necessary needed negotiate negotiation normal nothing obtain official original overseas ownership parent partner partnership patient penalty period permit personal practice prefer prevent privacy probably procedure proceed professional profit proper prove purpose quality quickly raise rather received recently recommend reduce reference refuse registration regular reject relation relationship release renewal replace represent requirement research resolve respond response responsible retainer safety saving saying search sector secure select selling serious serve settle settlement setup several shared shipping short signed signing signature similar simple single sister situation solution solve sometime source space speaking specific spend spent sponsor sponsorship spouse standard started starting staying submit submitted success successful suitable summary supply suppose talking telling temporary terminate termination testing thinking third thought threat timing title topic tourist trademark trading traffic training transaction translate translation transport treatment trial trouble unable understood union united university unknown unless unpaid useful usually vacation vehicle version victim violation visited visiting visitor voice wanted warning watch website welcome whatever whenever whole willing withdraw witness worker worried worry worse worst worth writing wrote yesterday yourself whatsapp almahy daily weekly yearly annual sheet patent least fixed payer variation freezing consultant adviser clinical quoted compliant licensed blackmail blackmailing custody mission merger audit payroll broker branding brand developer offshore escrow merger strategy article blog data deposit commission succession declaration statement budget budgeting investment invest trading showroom dealer copyright mediation litigation gratuity dismissal fired inheritance alimony guardianship defamation cybercrime refundable valuation bookkeeping forensic auditor auditing audio video photo image fight later short early agent board stock outlet exit clause income revenue bonus wealth minor supplier tender marketing inspection damage defect dismissed translator prison loan children".split(" ")
);
function looksMisspelled(word, target, maxDist) {
  if (word === target) return true;
  if (word.length < 5 || target.length < 5 || word[0] !== target[0] || REAL_WORDS.has(word) || knownWords.has(word)) return false;
  if (/[\u0600-\u06FF]/.test(word)) return false;
  return editDistance(word, target) <= maxDist;
}
function fuzzyConcept(t, lex) {
  if (t.length < 5 || REAL_WORDS.has(t) || knownWords.has(t) || /[\u0600-\u06FF]/.test(t)) return void 0;
  const maxD = t.length >= 8 ? 2 : 1;
  let best;
  let bestD = 99;
  for (const [w, c] of lex.words) {
    if (w.length < 5 || w[0] !== t[0] || Math.abs(w.length - t.length) > maxD) continue;
    const d = editDistance(t, w);
    if (d <= maxD && d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}
function conceptTokens(text, lex, fuzzy) {
  const norm = normalizeText(text);
  const padded = " " + norm.replace(/[^\p{L}\p{N}]+/gu, " ") + " ";
  let tokens = splitStem(norm);
  const out = [];
  for (const p of lex.phrases) {
    if (padded.includes(" " + p.text + " ")) {
      out.push(p.concept);
      const left = [...tokens];
      for (const part of p.parts) {
        const i = left.indexOf(part);
        if (i >= 0) left.splice(i, 1);
      }
      tokens = left;
    }
  }
  for (const t of tokens) {
    if (t.length < 2) continue;
    const exact = lex.words.get(t);
    if (exact) {
      out.push(exact);
      continue;
    }
    if (STOP.has(t)) continue;
    const fz = fuzzy ? fuzzyConcept(t, lex) : void 0;
    out.push(fz ?? t);
  }
  return out;
}
function conceptLabel(lex, token) {
  return lex.labels.get(token) ?? token;
}
var ARABIC_LETTERS = /[\u0600-\u06FF]/g;
var LATIN_LETTERS = /[A-Za-z]/g;
var ARABIZI_DIGIT = /^(?:[a-z]*[a-z][235679][a-z]*|[235679][a-z]{2,})$/;
var NOT_ARABIZI = /^(?:\d+(?:st|nd|rd|th|am|pm|k|kg)|(?:aed|usd|inr|sar)\d+)$/;
function detectStyle(message) {
  const arabic = (message.match(ARABIC_LETTERS) ?? []).length;
  const latin = (message.match(LATIN_LETTERS) ?? []).length;
  if (arabic > 0 && latin === 0) {
    return {
      style: "arabic",
      replyLang: "AR",
      label: "Arabic",
      mirror: "The client writes in Arabic. Reply in Arabic."
    };
  }
  if (arabic > 0) {
    return {
      style: "arabic-english",
      replyLang: arabic >= latin ? "AR" : "EN",
      label: "Arabic mixed with English words",
      mirror: 'The client mixes Arabic and English words. Understand both. Reply in the main language they used and keep their English terms (for example "invoice", "documents") as they wrote them.'
    };
  }
  const tokens = message.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let arabizi = 0;
  let manglish = 0;
  let hinglish = 0;
  for (const t of tokens) {
    if (ARABIZI_MARKERS.has(t)) arabizi++;
    if (MANGLISH_MARKERS.has(t)) manglish++;
    if (HINGLISH_MARKERS.has(t)) hinglish++;
    if (ARABIZI_DIGIT.test(t) && !NOT_ARABIZI.test(t)) arabizi += 2;
  }
  const top = Math.max(arabizi, manglish, hinglish);
  if (top > 0) {
    if (arabizi === top) {
      return {
        style: "arabizi",
        replyLang: "AR",
        label: "Arabic written in English letters (Arabizi)",
        mirror: "The client writes Arabic using English letters and numbers (for example 3 for \u0639, 7 for \u062D). Understand it as Arabic. Reply in simple Arabic script."
      };
    }
    if (manglish === top) {
      return {
        style: "manglish",
        replyLang: "EN",
        label: "Manglish (Malayalam in English letters)",
        mirror: "The client writes Manglish: Malayalam words in English letters mixed with English. Understand it fully. Reply ONLY in clear, warm, professional English, without any Malayalam words. Never make the client feel their language is a problem."
      };
    }
    return {
      style: "hinglish",
      replyLang: "EN",
      label: "Hindi / Urdu in English letters",
      mirror: "The client writes Hindi or Urdu in English letters mixed with English. Understand it fully. Reply ONLY in clear, warm, professional English, without any Hindi or Urdu words."
    };
  }
  return {
    style: "english",
    replyLang: "EN",
    label: "English",
    mirror: "The client writes in English. Reply in English."
  };
}

// src/training/store.ts
var DEFAULT_SETTINGS = {
  firmName: "Almahy for Legal Services",
  assistantName: "Almahy Assistant",
  formality: "formal",
  signatureEn: "\u2014 Almahy for Legal Services",
  signatureAr: "\u2014 \u0645\u0643\u062A\u0628 \u0627\u0644\u0645\u0627\u062D\u064A \u0644\u0644\u062E\u062F\u0645\u0627\u062A \u0627\u0644\u0642\u0627\u0646\u0648\u0646\u064A\u0629",
  discloseAi: true,
  fallbackEn: "Thank you for your question. I have shared it with your lawyer, who will get back to you shortly.",
  fallbackAr: "\u0634\u0643\u0631\u0627\u064B \u0644\u0633\u0624\u0627\u0644\u0643. \u062A\u0645\u062A \u0645\u0634\u0627\u0631\u0643\u062A\u0647 \u0645\u0639 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0627\u0644\u0645\u062E\u062A\u0635\u060C \u0648\u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0642\u0631\u064A\u0628\u0627\u064B.",
  escalationEn: "This matter needs your lawyer's personal attention. I have passed it on, and they will contact you shortly.",
  escalationAr: "\u0647\u0630\u0627 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u064A\u062D\u062A\u0627\u062C \u0625\u0644\u0649 \u0645\u062A\u0627\u0628\u0639\u0629 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0634\u062E\u0635\u064A\u0627\u064B. \u062A\u0645 \u062A\u062D\u0648\u064A\u0644\u0647 \u0625\u0644\u064A\u0647 \u0648\u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0642\u0631\u064A\u0628\u0627\u064B.",
  schedulingEn: "I would be happy to arrange a meeting with our team. Which day and time would suit you?",
  schedulingAr: "\u064A\u0633\u0639\u062F\u0646\u064A \u062A\u0631\u062A\u064A\u0628 \u0627\u062C\u062A\u0645\u0627\u0639 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627. \u0645\u0627 \u0627\u0644\u064A\u0648\u0645 \u0648\u0627\u0644\u0648\u0642\u062A \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u0627\u0646 \u0644\u0643\u061F",
  humanVersion: 3,
  aiEnabled: true,
  aiProvider: "openai",
  aiModel: "gpt-4o-mini",
  geminiModel: "gemini-2.5-flash",
  relevanceRegion: "d7b62b",
  relevanceProjectId: "ce1ca625-1d96-58be-8d61-584399d3a845",
  relevanceAgentId: "",
  mirrorStyle: true,
  arabicStyle: "gulf",
  autopilotEnabled: true,
  autoReplyMode: "all",
  aiHandlesSensitive: true,
  autoBook: true,
  zoomVoiceAgent: true,
  receptionistVersion: 1,
  lawyerApproval: true,
  approvalWaitMin: 5,
  autoLearn: true,
  notifyStaff: true,
  replyDelaySec: 0,
  bookingDays: [0, 1, 2, 3, 4],
  bookingStart: "09:00",
  bookingEnd: "19:00",
  slotMinutes: 30,
  bookingDaysAhead: 7
};
var SAMPLE_QAS = [
  {
    id: "sample-1",
    question: "What documents should I bring to my first consultation?",
    answer: "Please bring a valid Emirates ID or passport, any contracts or notices related to your matter, and any court papers you have received. Your lawyer will tell you if anything else is needed.",
    lang: "EN",
    category: "Documents",
    sample: true
  },
  {
    id: "sample-2",
    question: "\u0645\u0627 \u0647\u064A \u0627\u0644\u0645\u0633\u062A\u0646\u062F\u0627\u062A \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0644\u0644\u0627\u0633\u062A\u0634\u0627\u0631\u0629 \u0627\u0644\u0623\u0648\u0644\u0649\u061F",
    answer: "\u064A\u0631\u062C\u0649 \u0625\u062D\u0636\u0627\u0631 \u0627\u0644\u0647\u0648\u064A\u0629 \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A\u064A\u0629 \u0623\u0648 \u062C\u0648\u0627\u0632 \u0627\u0644\u0633\u0641\u0631\u060C \u0648\u0623\u064A \u0639\u0642\u0648\u062F \u0623\u0648 \u0625\u0634\u0639\u0627\u0631\u0627\u062A \u0645\u062A\u0639\u0644\u0642\u0629 \u0628\u0645\u0648\u0636\u0648\u0639\u0643\u0645\u060C \u0648\u0623\u064A \u0623\u0648\u0631\u0627\u0642 \u0635\u0627\u062F\u0631\u0629 \u0639\u0646 \u0627\u0644\u0645\u062D\u0643\u0645\u0629. \u0633\u064A\u062E\u0628\u0631\u0643\u0645 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0625\u0646 \u0644\u0632\u0645 \u0623\u064A \u0645\u0633\u062A\u0646\u062F \u0622\u062E\u0631.",
    lang: "AR",
    category: "Documents",
    sample: true
  },
  {
    id: "sample-3",
    question: "How can I pay my invoice?",
    answer: "The payment details are on your invoice. If you need help, reply here and our finance team will assist you.",
    lang: "EN",
    category: "Fees & payments",
    sample: true,
    aliases: ["invoice engane pay cheyyum?", "kif adfa3 el fatora?", "invoice kaise pay karna hai?"],
    translation: "\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062F\u0641\u0639 \u0645\u0648\u062C\u0648\u062F\u0629 \u0641\u064A \u0627\u0644\u0641\u0627\u062A\u0648\u0631\u0629. \u0625\u0630\u0627 \u0627\u062D\u062A\u062C\u062A \u0645\u0633\u0627\u0639\u062F\u0629\u060C \u0631\u062F \u0647\u0646\u0627 \u0648\u0633\u064A\u0633\u0627\u0639\u062F\u0643 \u0641\u0631\u064A\u0642 \u0627\u0644\u0645\u0627\u0644\u064A\u0629."
  },
  {
    id: "sample-4",
    question: "What are your office hours?",
    answer: "Our office is open Sunday to Thursday, 9:00 am to 7:00 pm UAE time. We are closed on Friday and Saturday.",
    lang: "EN",
    category: "General",
    sample: true
  },
  {
    id: "sample-5",
    question: "\u0645\u0627 \u0647\u064A \u0633\u0627\u0639\u0627\u062A \u0627\u0644\u0639\u0645\u0644\u061F",
    answer: "\u0645\u0643\u062A\u0628\u0646\u0627 \u0645\u0641\u062A\u0648\u062D \u0645\u0646 \u0627\u0644\u0623\u062D\u062F \u0625\u0644\u0649 \u0627\u0644\u062E\u0645\u064A\u0633\u060C \u0645\u0646 9 \u0635\u0628\u0627\u062D\u0627\u064B \u062D\u062A\u0649 7 \u0645\u0633\u0627\u0621\u064B \u0628\u062A\u0648\u0642\u064A\u062A \u0627\u0644\u0625\u0645\u0627\u0631\u0627\u062A. \u0646\u063A\u0644\u0642 \u064A\u0648\u0645\u064A \u0627\u0644\u062C\u0645\u0639\u0629 \u0648\u0627\u0644\u0633\u0628\u062A.",
    lang: "AR",
    category: "General",
    sample: true
  }
];
var DEFAULT_WHATSAPP_ROUTES = [];
var SAMPLE_STAFF = /* @__PURE__ */ new Set(["Adv. Tariq Al-Mansoori", "Adv. Layla Hassan", "Nadia K.", "Sara Al-Suwaidi"]);
var TEAM_NAME = "Our team";
var DEFAULT_DATA = {
  qas: SAMPLE_QAS,
  docs: [],
  customRules: [
    { id: "rule-1", text: "Never share information about other clients or other cases.", enabled: true },
    {
      id: "rule-2",
      text: "Only state hearing dates and case status that appear in the approved case facts.",
      enabled: true
    },
    { id: "rule-3", text: "Never promise a court outcome or a decision date.", enabled: true }
  ],
  whatsappRoutes: DEFAULT_WHATSAPP_ROUTES,
  glossary: [],
  examples: [],
  escalateTopics: [
    "legal advice",
    "my chances",
    "should i sue",
    "complaint",
    "refund",
    "urgent",
    "\u0627\u0633\u062A\u0634\u0627\u0631\u0629 \u0642\u0627\u0646\u0648\u0646\u064A\u0629",
    "\u0634\u0643\u0648\u0649",
    "\u062F\u0639\u0648\u0649",
    "\u0639\u0627\u062C\u0644"
  ],
  settings: DEFAULT_SETTINGS,
  corrections: [],
  testCount: 0,
  exported: false
};
function mergeSettings(saved) {
  const merged = { ...DEFAULT_SETTINGS, ...saved ?? {} };
  if (!saved?.receptionistVersion) merged.zoomVoiceAgent = true;
  return merged;
}
function syncStaffPhone(route, phone = route.staffPhone ?? "") {
  const next = phone.trim();
  const previousNumbers = [route.staffPhone, route.whatsappNumber].map((value) => (value || "").trim()).filter((value, index, all) => value && value !== next && all.indexOf(value) === index);
  let staffContact = route.staffContact || "";
  for (const previous of previousNumbers) {
    if (staffContact.includes(previous)) staffContact = staffContact.split(previous).join(next);
    else {
      const digits2 = previous.replace(/\D/g, "");
      if (digits2.length >= 8) {
        staffContact = staffContact.replace(
          /\+?\d[\d\s-]{7,}\d/g,
          (part) => part.replace(/\D/g, "") === digits2 ? next : part
        );
      }
    }
  }
  staffContact = staffContact.replace(/\s·\s*$/, "").replace(/^\s·\s*/, "").replace(/\s·\s·\s/g, " \xB7 ").trim();
  return {
    ...route,
    staffPhone: next || void 0,
    whatsappNumber: next,
    staffContact
  };
}
function syncStaffNumbers(routes) {
  return routes.filter((route) => !(/^wa-route-\d$/.test(route.id) && SAMPLE_STAFF.has(route.staffName))).map((route) => route.staffPhone?.trim() ? syncStaffPhone(route, route.staffPhone) : route);
}
var normalize = normalizeText;
var knownFor = null;
function lexiconFor(data) {
  if (!knownFor || knownFor.qas !== data.qas || knownFor.docs !== data.docs) {
    const words = /* @__PURE__ */ new Set();
    const add = (text) => text && rawTokens(text).forEach((w) => w.length >= 5 && words.add(w));
    for (const qa of data.qas) {
      if (qa.learned) continue;
      add(qa.question);
      add(qa.answer);
    }
    for (const doc of data.docs) add(doc.text);
    knownFor = { qas: data.qas, docs: data.docs, words };
  }
  setKnownWords(knownFor.words);
  return getLexicon(data.glossary ?? []);
}
function clientConcepts(message, data) {
  return new Set(conceptTokens(message, lexiconFor(data), true));
}
var taughtCache = /* @__PURE__ */ new Map();
function taughtConcepts(text, lex) {
  const key = lex.signature + "" + text;
  const hit = taughtCache.get(key);
  if (hit) return hit;
  if (taughtCache.size > 4e3) taughtCache.clear();
  const set = new Set(conceptTokens(text, lex, false));
  taughtCache.set(key, set);
  return set;
}
function overlapScore(q, k) {
  if (q.size === 0 || k.size === 0) return 0;
  let overlap = 0;
  q.forEach((t) => {
    if (tokensMatchFuzzy(t, k)) overlap++;
  });
  return overlap / Math.sqrt(q.size * k.size);
}
var VAGUE = /* @__PURE__ */ new Set([
  "where",
  "today",
  "tomorrow",
  "yesterday",
  "time",
  "day",
  "date",
  "week",
  "office",
  "team",
  "client",
  "person",
  "people",
  "speak",
  "talk",
  "chat",
  "work",
  "start",
  "open",
  "set",
  "same",
  "result",
  "first",
  "name",
  "number",
  "dubai",
  "uae",
  "almahy",
  "online",
  "whatsapp",
  "message",
  "reply",
  "call",
  "problem",
  "issue",
  "situation",
  "test",
  "testing",
  "hello",
  "morning",
  "evening",
  "#legal",
  "#case",
  "#lawyer",
  "#status",
  "#money",
  "#meeting",
  "#court",
  "\u0645\u0643\u062A\u0628",
  "\u0641\u0631\u064A\u0642",
  "\u0627\u0644\u064A\u0648\u0645",
  "\u0648\u0642\u062A",
  "\u062F\u0628\u064A",
  "\u0634\u0631\u0643\u0647",
  "long",
  "quickly",
  "personal",
  "company",
  "business",
  "family",
  "year",
  "\u064A\u0648\u0645",
  "\u0645\u0634\u0643\u0644\u0647",
  "safe"
]);
var plainText = (s) => normalizeText(s).replace(/[^\p{L}\p{N}]+/gu, " ").trim();
function matchScore(q, k) {
  const score = overlapScore(q, k);
  if (!score) return 0;
  if (q.size === 1) {
    const only = [...q][0];
    if (VAGUE.has(only) || k.size > 1) return 0;
  }
  if ([...q].every((t) => VAGUE.has(t))) return 0;
  return score;
}
function qaVariants(qa) {
  return [qa.question, ...qa.aliases ?? []].filter((s) => s.trim());
}
function answerFor(qa, lang) {
  const base2 = lang !== qa.lang && qa.translation?.trim() ? qa.translation.trim() : qa.answer;
  return qa.followUp?.trim() ? `${base2}

${qa.followUp.trim()}` : base2;
}
function wrapReply(body, lang, data, isFirst) {
  const s = data.settings;
  if (!isFirst || !s.discloseAi) return body;
  const disclosure = lang === "AR" ? `(\u0647\u0630\u0647 \u0631\u0633\u0627\u0644\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0627\u0644\u0630\u0643\u064A \u0644\u062F\u0649 ${s.firmName}\u060C \u0648\u064A\u062A\u0645 \u0625\u0637\u0644\u0627\u0639 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0627\u0644\u0645\u062E\u062A\u0635 \u0639\u0644\u0649 \u0627\u0644\u0623\u0645\u0648\u0631 \u0627\u0644\u0645\u0647\u0645\u0629.)` : `(This is the AI assistant of ${s.firmName}. Your lawyer is kept informed of anything important.)`;
  return `${body}

${disclosure}`;
}
function pickVariant(options, seed) {
  let h = 0;
  for (const ch of seed) h = h * 31 + ch.charCodeAt(0) >>> 0;
  return options[h % options.length];
}
var GREETING_PATTERNS = [
  /^(hi+|hii+|hello+|helo+|hey+|hai|good\s*(morning|afternoon|evening)|greetings|namaskaram|namaste|salam(\s*alaikum)?|(assalamu?|asalam(u)?|assalam)\s*(alaikum|alaykum|aleykum)|marhaba+|mrhba|ahlan(\s*wa\s*sahlan)?)(\s+(there|sir|madam|mam|team|bro|bhai|habibi|chetta|chechi|brother|everyone|all))?[!.?,\s]*$/i,
  /^(مرحبا+|اهلا+|أهلا+|هلا+|هاي|هلو|السلام\s*عليكم|سلام\s*عليكم|صباح\s*الخير|مساء\s*الخير)[!.؟،,\s]*$/i
];
function smallTalkReply(message, lang, firmName) {
  const text = message.trim();
  if (/^(how\s*(are|r)\s*(you|u)(\s*doing)?|how'?s\s*it\s*going|kifak|kifek|keef\s*halak)(\s+(sir|madam|mam))?[!.?,\s]*$/i.test(text) || /^(كيف\s*حالك|كيفك|شلونك)[!.؟،,\s]*$/i.test(text)) {
    return lang === "AR" ? "\u0628\u062E\u064A\u0631\u060C \u0634\u0643\u0631\u0627\u064B \u0644\u0643. \u0643\u064A\u0641 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643 \u0627\u0644\u064A\u0648\u0645\u061F" : "I'm well, thank you. How can I help you today?";
  }
  if (/^(who\s+are\s+you|what\s+are\s+you)(\s+(sir|madam|mam))?[!.?,\s]*$/i.test(text) || /^(مين\s*معي|من\s*معي|من\s*انت|من\s*أنت)[!.؟،,\s]*$/i.test(text)) {
    return lang === "AR" ? `\u0623\u0646\u0627 \u0627\u0644\u0645\u0633\u0627\u0639\u062F \u0644\u062F\u0649 ${firmName}. \u0643\u064A\u0641 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643 \u0627\u0644\u064A\u0648\u0645\u061F` : `I'm the assistant for ${firmName}. How can I help you today?`;
  }
  if (/^((hi|hello|hey)[\s,!.]*)?((i|we)\s+)?((need|want|would\s+like|require)\s+)?((some|your|an?)\s+)?((can|could|will)\s+(you|u)\s+)?(please\s+|pls\s+)?(help|assist|assistance|support)(\s+(me|us))?(\s+(please|pls|plz|sir|madam|mam))?[!.?,\s]*$/i.test(text) || /^(ممكن\s+|هل\s+)?((احتاج|أحتاج|محتاج|محتاجة|اريد|أريد|ابغى|ابغي|ابي|أبي|ابا|عندي)\s+)?(مساعدة|مساعده|ساعدني|ساعدوني|تساعدني|تساعدوني|مساعدتك|مساعدتكم)(\s+(من\s+فضلك|لو\s+سمحت))?[!.؟،,\s]*$/.test(text)) {
    return lang === "AR" ? "\u0628\u0627\u0644\u062A\u0623\u0643\u064A\u062F\u060C \u064A\u0633\u0639\u062F\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643. \u0645\u0627 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0627\u0644\u0630\u064A \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0645\u0633\u0627\u0639\u062F\u0629 \u0641\u064A\u0647\u061F" : "Of course, I am happy to help. What do you need help with?";
  }
  if (/^(are\s+you\s+there|you\s+there)[!.?,\s]*$/i.test(text)) {
    return lang === "AR" ? "\u0646\u0639\u0645\u060C \u0623\u0646\u0627 \u0647\u0646\u0627. \u0643\u064A\u0641 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643\u061F" : "Yes, I'm here. How can I help you?";
  }
  return null;
}
var THANKS_PATTERNS = [
  /^((ok|okay|okk|alright|great)[\s,!.]+)?(thanks+|thnks+|thx|tnx|thankyou|thank\s*(you|u)(\s*so\s*much|\s*very\s*much)?|ty|ok(ay)?|okk+|great\s*thanks|appreciated|shukran|shukriya|nanni|jazakallah|jazak\s*allah)(\s+(sir|madam|mam|bro|bhai|habibi|chetta|chechi))?[!.?,\s]*$/i,
  /^(شكرا+|شكراً+(\s*جزيلا|\s*لك|\s*لكم)?|جزاكم\s*الله\s*خيرا|مشكور|ثانكس|ثانك\s*يو|يعطيك\s*العافية|تسلم|ممتاز|تمام)[!.؟،,\s]*$/i
];
function tokensMatchFuzzy(clientToken, targetSet) {
  if (targetSet.has(clientToken)) return true;
  if (clientToken.startsWith("#") || clientToken.length < 5) return false;
  const maxDist = clientToken.length >= 8 ? 2 : 1;
  for (const k of targetSet) {
    if (k.startsWith("#")) continue;
    if (looksMisspelled(clientToken, k, maxDist)) return true;
  }
  return false;
}
function matchStaffRoute(message, data) {
  const routes = (data.whatsappRoutes ?? []).filter((r) => r.enabled);
  if (routes.length === 0) return void 0;
  const chosen = bestStaffRoute(message, data) ?? routes[routes.length - 1];
  return {
    lineLabel: chosen.label,
    whatsappNumber: chosen.staffPhone?.trim() || chosen.whatsappNumber,
    staffName: chosen.staffName,
    staffRole: chosen.staffRole,
    staffContact: chosen.staffContact
  };
}
function bestStaffRoute(message, data) {
  const routes = (data.whatsappRoutes ?? []).filter((r) => r.enabled);
  const lex = lexiconFor(data);
  const msgTokens = conceptTokens(message, lex, true);
  const normMsg = normalize(message);
  let best = null;
  for (const route of routes) {
    const keywords = route.caseTypes.split(/[,،|]+/).map((s) => s.trim()).filter(Boolean);
    const kwTokens = new Set(keywords.flatMap((kw) => conceptTokens(kw, lex, false)));
    let hits = 0;
    for (const kw of keywords) {
      const nkw = normalize(kw);
      if (nkw && normMsg.includes(nkw)) hits += 2;
    }
    for (const t of msgTokens) {
      if (tokensMatchFuzzy(t, kwTokens)) hits += 1;
    }
    const about2 = `${route.staffRole} ${route.profile ?? ""} ${(route.profileFiles ?? []).map((f) => f.text).join(" ")}`;
    if (about2.trim()) {
      const profileTokens = new Set(conceptTokens(about2, lex, false));
      let profileHits = 0;
      for (const t of msgTokens) {
        if (t.length >= 4 && tokensMatchFuzzy(t, profileTokens)) profileHits += 1;
      }
      hits += Math.min(profileHits, 6);
    }
    if (hits > 0 && (!best || hits > best.hits)) {
      best = { route, hits };
    }
  }
  return best?.route;
}
function chunkDoc(text) {
  const paras = text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const out = [];
  for (const p of paras) {
    if (p.length <= 500) {
      out.push(p);
      continue;
    }
    let buf = "";
    for (const sentence of p.split(/(?<=[.!?؟])\s+/)) {
      if ((buf + " " + sentence).length > 450 && buf) {
        out.push(buf.trim());
        buf = sentence;
      } else {
        buf += " " + sentence;
      }
    }
    if (buf.trim()) out.push(buf.trim());
  }
  return out;
}
function candidatesFor(data) {
  const out = data.qas.map((qa) => ({
    id: qa.id,
    lang: qa.lang,
    label: qa.question,
    variants: qaVariants(qa),
    answer: (lang) => answerFor(qa, lang),
    kind: "qa"
  }));
  for (const ex of data.examples ?? []) {
    if (/https?:\/\/|\bbooked\b|تم حجز|محجوز/i.test(ex.reply)) continue;
    out.push({
      id: ex.id,
      lang: detectStyle(ex.client).replyLang,
      label: `Example: ${ex.client}`,
      variants: [ex.client],
      answer: () => ex.reply,
      kind: "example"
    });
  }
  return data.settings.zoomVoiceAgent ? out.filter((c) => c.id !== "team-meeting" && c.id !== "ex-team-2") : out;
}
function replyLanguage(message, style, data) {
  if (data.settings.mirrorStyle === false) return /[\u0600-\u06FF]/.test(message) ? "AR" : "EN";
  return style.replyLang;
}
function askAssistant(message, data, isFirst) {
  const s = data.settings;
  const style = detectStyle(message);
  const lang = replyLanguage(message, style, data);
  const lex = lexiconFor(data);
  const q = new Set(conceptTokens(message, lex, true));
  const understood = Array.from(q).filter((t) => t.startsWith("#")).map((t) => conceptLabel(lex, t));
  const wrap = (body) => wrapReply(body, lang, data, isFirst);
  const routedStaff = matchStaffRoute(message, data);
  const common = { lang, routedStaff, inputStyle: { label: style.label, replyLang: lang, understood } };
  const normMsg = normalize(message);
  const trimmedMsg = message.trim();
  const smallTalk = smallTalkReply(trimmedMsg, lang, s.firmName);
  if (smallTalk) {
    return {
      ...common,
      kind: "greeting",
      confidence: 1,
      body: smallTalk,
      reason: "Answered the client\u2019s small talk.",
      reply: wrap(smallTalk)
    };
  }
  if (GREETING_PATTERNS.some((rx) => rx.test(trimmedMsg))) {
    const body = lang === "AR" ? isFirst ? `\u0623\u0647\u0644\u0627\u064B \u0628\u0643 \u0641\u064A ${s.firmName}. \u0643\u064A\u0641 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643 \u0627\u0644\u064A\u0648\u0645\u061F` : "\u0646\u0639\u0645\u060C \u0623\u0646\u0627 \u0647\u0646\u0627. \u0643\u064A\u0641 \u064A\u0645\u0643\u0646\u0646\u064A \u0645\u0633\u0627\u0639\u062F\u062A\u0643\u061F" : isFirst ? `Hello, and welcome to ${s.firmName}. How can I help you today?` : "Yes, I'm here. How can I help you?";
    return {
      ...common,
      kind: "greeting",
      confidence: 1,
      body,
      reason: isFirst ? "Welcomed the client and asked how to help." : "Answered a later hello without repeating the first welcome.",
      reply: wrap(body)
    };
  }
  if (THANKS_PATTERNS.some((rx) => rx.test(trimmedMsg))) {
    const body = pickVariant(
      lang === "AR" ? ["\u0639\u0644\u0649 \u0627\u0644\u0631\u062D\u0628 \u0648\u0627\u0644\u0633\u0639\u0629. \u0644\u0627 \u062A\u062A\u0631\u062F\u062F \u0641\u064A \u0627\u0644\u062A\u0648\u0627\u0635\u0644 \u0625\u0630\u0627 \u0627\u062D\u062A\u062C\u062A \u0623\u064A \u0634\u064A\u0621 \u0622\u062E\u0631.", "\u0627\u0644\u0639\u0641\u0648\u060C \u064A\u0633\u0639\u062F\u0646\u0627 \u062E\u062F\u0645\u062A\u0643 \u062F\u0627\u0626\u0645\u0627\u064B."] : [
        "You're most welcome. Please let me know if there is anything else I can help with.",
        "My pleasure. Feel free to reach out if you need anything further."
      ],
      message
    );
    return {
      ...common,
      kind: "greeting",
      confidence: 1,
      body,
      reason: "Polite human-like closing / acknowledgement.",
      reply: wrap(body)
    };
  }
  const hit = data.escalateTopics.find((t) => {
    if (normMsg.includes(normalize(t))) return true;
    const topicTokens = conceptTokens(t, lex, false);
    return topicTokens.length > 0 && topicTokens.every((x) => tokensMatchFuzzy(x, q));
  });
  if (hit) {
    return {
      ...common,
      kind: "escalated",
      confidence: 1,
      reason: `Matched escalation topic "${hit}" \u2014 routed only to ${routedStaff?.staffName ?? "assigned lawyer"}`,
      reply: wrap(lang === "AR" ? s.escalationAr : s.escalationEn)
    };
  }
  let best = null;
  const plainMsg = plainText(message);
  const sendingDocs = q.has("#document") && q.size === 1 && /\b(sent|send|sending|attach|attached|uploaded|forwarded)\b|ارسلت|أرسلت|ارسل|أرسل|ارسلوا/i.test(message);
  if (plainMsg && !sendingDocs) {
    for (const cand of candidatesFor(data)) {
      let score = 0;
      for (const v of cand.variants) {
        if (plainText(v) === plainMsg) score = 1.1;
        else score = Math.max(score, matchScore(q, taughtConcepts(v, lex)));
      }
      if (cand.kind === "example") {
        if (score < 0.75) continue;
        score -= 0.05;
      }
      if (!score) continue;
      const adjusted = score + (cand.lang === lang ? 0.02 : 0);
      const bestAdjusted = best ? best.score + (best.cand.lang === lang ? 0.02 : 0) : -1;
      if (adjusted > bestAdjusted) best = { cand, score };
    }
  }
  const qaReply = (b) => {
    const answer = b.cand.answer(lang);
    return {
      ...common,
      kind: "qa",
      confidence: Math.min(1, b.score),
      sourceLabel: b.cand.label,
      sourceId: b.cand.id,
      matchedAnswer: answer,
      reply: wrap(answer)
    };
  };
  if (best && best.score >= 0.75) return qaReply(best);
  const clientWillCall = /\b(i|we)('ll|\s+will|\s+shall|\s+am going to)\s+(call|ring|phone)\b/i.test(message);
  const wantsMeeting = q.has("#meeting") && !clientWillCall || q.has("#book") && q.has("#consultation") || /\b(speak|talk|chat)\s+(to|with)\s+(someone|somebody|anyone|(a|an|the|your|one of your)\s+(team|lawyer|advocate|consultant|member|person|staff))/i.test(message) || /(أتحدث|اتحدث|أتكلم|اتكلم|أكلم|اكلم)\s+(مع|إلى|الى)?\s*(أحد|احد|شخص|فريق|الفريق|محامي|المحامي)/.test(message);
  if (wantsMeeting) {
    return {
      ...common,
      kind: "scheduling",
      confidence: 0.9,
      reason: `Meeting request detected \u2014 assigned to ${routedStaff?.staffName ?? "scheduling coordinator"}`,
      reply: wrap(
        lang === "AR" ? /فريق/.test(s.schedulingAr) ? s.schedulingAr : DEFAULT_SETTINGS.schedulingAr : /\bteam\b/i.test(s.schedulingEn) ? s.schedulingEn : DEFAULT_SETTINGS.schedulingEn
      )
    };
  }
  if (best && best.score >= 0.45) return qaReply(best);
  let bestChunk = null;
  if (q.size >= 2 && !(q.has("#case") && q.has("#status"))) {
    for (const doc of data.docs) {
      if (doc.source === "Articles") continue;
      for (const chunk of chunkDoc(doc.text)) {
        const k = taughtConcepts(chunk, lex);
        let overlap = 0;
        q.forEach((t) => {
          if (tokensMatchFuzzy(t, k)) overlap++;
        });
        if (overlap < 2) continue;
        const score = overlap / q.size;
        if (!bestChunk || score > bestChunk.score) bestChunk = { doc, text: chunk, score };
      }
    }
  }
  if (bestChunk && bestChunk.score >= 0.55) {
    return {
      ...common,
      kind: "document",
      confidence: Math.min(1, bestChunk.score * 0.85),
      sourceLabel: bestChunk.doc.title,
      sourceId: bestChunk.doc.id,
      matchedAnswer: bestChunk.text,
      reply: wrap(bestChunk.text)
    };
  }
  return {
    ...common,
    kind: "unknown",
    confidence: best ? best.score : 0,
    reason: `No taught answer or document matches \u2014 routed privately to ${routedStaff?.staffName ?? "assigned lawyer"}`,
    reply: wrap(lang === "AR" ? s.fallbackAr : s.fallbackEn)
  };
}
function qaPromptText(q) {
  const lines = [`Q (${q.lang} \xB7 ${q.category}): ${q.question}`];
  if (q.aliases?.length) lines.push(`Also asked as: ${q.aliases.join(" | ")}`);
  lines.push(`A: ${q.answer}`);
  if (q.translation?.trim()) {
    lines.push(`A (${q.lang === "EN" ? "Arabic" : "English"} version): ${q.translation.trim()}`);
  }
  if (q.followUp?.trim()) lines.push(`Then ask: ${q.followUp.trim()}`);
  return lines.join("\n");
}
function languageRules(d) {
  const s = d.settings;
  return [
    `LANGUAGES & WRITING STYLES`,
    `- Clients write in English, Arabic, English and Arabic mixed in one message, Arabic typed in English letters ("Arabizi", for example 3ayez, fatora, mawid, kif adfa3), Manglish (Malayalam typed in English letters, for example "invoice engane pay cheyyum", "appointment venam"), and Hindi or Urdu typed in English letters. Understand all of them fully, including spelling mistakes.`,
    s.mirrorStyle ? `- Reply the way the client writes, like a real person would: Arabic to Arabic, English to English, the main language when they mix, and clear, professional English to Manglish or Hindi / Urdu. Keep any English terms the client used, such as "invoice" or "documents".` : `- Reply in Arabic if the client writes Arabic letters, otherwise in English.`,
    s.arabicStyle === "gulf" ? `- Arabic replies: courteous, professional Arabic with a natural Gulf (Emirati) tone, as a respected law firm writes on WhatsApp. No slang, and not stiff letter Arabic either.` : `- Arabic replies: clear, simple Modern Standard Arabic. Respectful and easy to read.`,
    `- When a taught answer exists in only one language, give the same facts in the client's language. Never change the facts, amounts, names, or dates.`,
    `- Never comment on the client's spelling or language. Just answer.`
  ];
}
function glossaryLines(d) {
  if (!d.glossary?.length) return [];
  return [
    `FIRM WORD MEANINGS (these words mean the same thing)`,
    ...d.glossary.map((g2) => `- ${g2.terms.join(" = ")}`),
    ``
  ];
}
function exampleLines(d) {
  if (!d.examples?.length) return [];
  return [
    `EXAMPLES OF HOW THE FIRM TALKS (copy this voice, length and warmth; do not copy the facts into other answers)`,
    ...d.examples.filter((x) => !(d.settings.zoomVoiceAgent && x.id === "ex-team-2")).slice(0, 20).map((x) => `Client: ${x.client}
Reply: ${x.reply}`),
    ``
  ];
}
function buildSystemPrompt(d) {
  const s = d.settings;
  const rules = d.customRules.filter((r) => r.enabled && !(s.zoomVoiceAgent && r.id === "rule-team-meetings")).map((r) => `- ${r.text}`);
  const realQas = d.qas.filter((q) => !q.sample);
  const qasToInclude = realQas.length > 0 ? realQas : d.qas;
  const qaBlock = qasToInclude.map(qaPromptText).join("\n\n");
  const docBlock = d.docs.map((doc) => `### Document: ${doc.title} (${doc.lang})
${doc.text.slice(0, 6e3)}`).join("\n\n");
  const routesBlock = (d.whatsappRoutes ?? []).filter((r) => r.enabled).map(
    (r) => `- ${r.label} (${r.whatsappNumber}) \u2192 Route ONLY to ${r.staffName} (${r.staffRole}, ${r.staffContact}) when chat involves: ${r.caseTypes}`
  ).join("\n");
  return [
    `You are ${s.assistantName}, the human-like AI receptionist and legal client assistant of ${s.firmName}, a law firm in the UAE.`,
    ``,
    `SPELLING MISTAKES & TYPO TOLERANCE`,
    `- Clients frequently write with spelling mistakes, typos, voice-to-text errors, or mixed Arabic/English (e.g., "documnts", "consltation", "invioce").`,
    `- Always infer the client's true meaning despite any spelling or grammar mistakes, and answer their question smoothly without criticizing their spelling.`,
    ``,
    `MULTI-WHATSAPP LINES & STRICT STAFF ROUTING (ISOLATION)`,
    `- Every incoming client chat must be routed ONLY to the single assigned staff member responsible for that case or WhatsApp line. Never broadcast case details to other staff:`,
    routesBlock || "(default reception routing)",
    ``,
    ...languageRules(d),
    ``,
    `PROFESSIONAL TONE`,
    `- Write like an experienced client-relations officer at a respected UAE law firm: courteous, clear, calm and helpful.`,
    `- Be ${s.formality === "formal" ? "professional and respectful" : "warm, friendly and professional"}. Never casual, never slang, never emojis.`,
    `- WhatsApp length: 2 to 4 short sentences. No letter-style greeting such as "Dear client", and no signature on routine replies.`,
    `- Answer the question first, precisely. Avoid filler openings such as "Certainly!" or "Great question".`,
    `- Use the client's name only if they gave it. Never use bullet points or headings in a chat reply.`,
    s.discloseAi ? `- In the first message of a conversation, say briefly that you are the firm's AI assistant and a lawyer reviews important matters.` : "",
    ``,
    `HOW TO RESEARCH & ANSWER`,
    `- Research the APPROVED Q&A and UPLOADED DOCUMENTS below first to answer the client's question accurately and immediately.`,
    `- If the client greets you ("Hi", "Hello", "\u0627\u0644\u0633\u0644\u0627\u0645 \u0639\u0644\u064A\u0643\u0645"), welcome them warmly and explain how you can help (appointments, required documents, invoices, or connecting them with their lawyer).`,
    `- If the answer is not in the approved knowledge, do not guess. Use this reply: "${s.fallbackEn}"`,
    ``,
    `ALWAYS HAND OVER TO A LAWYER when the client's message is about:`,
    ...d.escalateTopics.map((t) => `- ${t}`),
    `Then reply: "${s.escalationEn}"`,
    ``,
    `MEETINGS & AUTO-SCHEDULING`,
    `- Every meeting or call is with the firm's own people. Describe it to the client as a meeting with "our team" and never say that you or an AI will attend it.`,
    `- If the client asks for a meeting or call, reply along these lines: "${s.schedulingEn}"`,
    `- Offer only times that are free in the lawyer's calendar, then create the Zoom meeting and send the link.`,
    ``,
    `FIRM RULES`,
    ...rules,
    ``,
    ...glossaryLines(d),
    ...exampleLines(d),
    `APPROVED QUESTIONS & ANSWERS`,
    qaBlock || "(none added yet)",
    ``,
    docBlock ? `UPLOADED DOCUMENTS & POLICIES

${docBlock}` : ""
  ].filter((line) => line !== void 0).join("\n");
}

// server/relevance.ts
var relevanceReady = (cfg) => Boolean(cfg.relevanceKey);
var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
function channelRules(d) {
  const s = d.settings;
  const days = [...s.bookingDays].sort().map((i) => DAY_NAMES[i]).join(", ") || "Monday to Friday";
  const staff = d.whatsappRoutes.filter((r) => r.enabled).map((r) => `- ${r.label}: ${r.staffName}${r.staffContact ? ` (${r.staffContact})` : ""}${r.calendarId ? `, calendar ${r.calendarId}` : ""}`);
  return [
    ``,
    `WHATSAPP AUTO-REPLY (you answer the firm's WhatsApp by yourself)`,
    `- Incoming messages look like "New WhatsApp reply from <name>:" then the client's words, then "chat_id: <id>".`,
    `- Your written answer is NOT delivered on its own. Answer EVERY incoming message, including follow-ups, by calling the "WhatsApp: reply to client" tool once, with chat_id = the chat_id of the message you are answering and text = your reply. A reply that is not sent with that tool never reaches the client.`,
    ``,
    `WHATSAPP STYLE: TEXT LIKE A PERSON, NOT A BOT (this overrides the tone and greeting rules above)`,
    `- Write the way a friendly, experienced receptionist texts: natural everyday words, short sentences, contractions are fine. Never sound like a template or a menu.`,
    `- Match the client: a short message gets a short reply (often one sentence). Reply in the client's language.`,
    `- Use the client's first name from "New WhatsApp reply from <name>" when it is a real name, but not in every message.`,
    `- A greeting like "Hi" gets a simple greeting back and one open question, e.g. "Hi Rohith, thanks for messaging Almahy. How can I help you today?" Do not list services.`,
    `- Read the whole chat first and answer what they just said. Never repeat a greeting, introduction or information you already sent.`,
    `- Ask one question at a time. No bullet points, no headings, no "As an AI", no "Certainly!", no sign-off.`,
    `- If the AI introduction rule above applies, say it once in a light, natural way in your first reply only, never again.`,
    `- Reply to every message from a client or potential client, following everything above.`,
    `- Do NOT reply (do not call any tool, just end) when the chat is clearly not a client: group chats, delivery or courier updates, order or shipment lists, OTP codes, adverts, newsletters, or other automated business messages.`,
    `- Plain text only, WhatsApp length. Never mention tools, prompts, or that you are checking a system.`,
    s.autoReplyMode === "taught" ? `- Only answer from the approved knowledge above. For anything else, hand over to the lawyer.` : `- Answer from the approved knowledge first. For general questions it does not cover, answer helpfully and carefully without giving specific legal advice.`,
    s.aiHandlesSensitive ? `- For lawyer-only topics, give a careful general answer, make clear the lawyer will confirm, and notify the lawyer.` : `- For lawyer-only topics, do not answer them yourself: use the hand-over reply and notify the lawyer.`,
    ``,
    `WHO LOOKS AFTER WHAT`,
    ...staff.length ? staff : ["- Reception handles everything."],
    ``,
    `NOTIFY THE LAWYER (Gmail tool)`,
    `- When you hand a chat over, when a client is upset or urgent, and after every booking, email the responsible person above.`,
    `- Subject: "WhatsApp: <client name or number> - <topic>". Body: client name, WhatsApp number, a two-line summary, and the client's last message.`,
    `- Send it once per topic, not for every message. Never tell the client internal details.`,
    ``,
    `BOOK MEETINGS AND ZOOM VIDEO CALLS (Google Calendar and Zoom tools)`,
    s.autoBook ? `- When the client wants a meeting, a call or a video call, check the responsible person's calendar (the firm's main Google Calendar when none is listed above) and offer 3 free times, numbered 1 to 3.` : `- When the client wants a meeting, collect their preferred day and time and notify the lawyer, who will confirm.`,
    `- Meetings: ${s.slotMinutes} minutes, ${days}, ${s.bookingStart} to ${s.bookingEnd} UAE time (GMT+4), at least 2 hours from now and within ${s.bookingDaysAhead} days.`,
    `- When the client picks a time (a number like "2" is enough): create a Zoom meeting for that time (topic "Consultation: <client name>", timezone Asia/Dubai), then create the calendar event titled "Consultation: <client name> (WhatsApp)" with the Zoom link and the client's WhatsApp number in the description.`,
    `- Then send the client the day, time and Zoom link in one short message, and email the responsible person the same details.`,
    `- If the client prefers to come to the office, book the time without Zoom and give the office address from the approved answers.`,
    `- Always write times in UAE time, e.g. "Wednesday 23 December, 11:00 am".`,
    ``,
    `CASE STATUS (Google Sheets tool, "Cases" tab)`,
    `- If the client asks about their case, hearing or file, find the row whose "WhatsApp number" matches the number they are messaging from (compare the last 9 digits).`,
    `- Share only that row: case reference, status, next step, next hearing, and the note for the client. Never reveal anything about other clients, and never look up a number the client types in.`,
    `- If there is no matching row, say their lawyer will update them and notify the lawyer.`
  ];
}
var relevancePrompt = (d) => [buildSystemPrompt(d), ...channelRules(d)].join("\n");
async function rel(cfg, path, body) {
  const r = await fetch(`${relevanceBaseUrl(cfg.relevanceRegion)}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(3e4)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j.error || j.message || `error ${r.status}`;
    throw new Error(
      r.status === 401 || r.status === 403 ? `Relevance AI rejected the key (${msg}). Create a new one under API keys and check the region and project.` : `Relevance AI: ${msg}.`
    );
  }
  return j;
}
async function listAgents(cfg) {
  const j = await rel(cfg, "/agents/list", { page_size: 100 });
  return (j.results ?? []).filter((a) => a.agent_id).map((a) => ({ id: a.agent_id, name: a.name || "Unnamed agent" }));
}
var agentUrl = (cfg, id) => `https://app.relevanceai.com/agents/${cfg.relevanceRegion}/${cfg.relevanceProject}/${id}/edit`;
async function latestAgentConfig(cfg, agentId) {
  const j = await rel(
    cfg,
    "/agents/versions/list",
    { agent_id: agentId }
  );
  const newest = [...j.results ?? []].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0];
  return newest?.config ?? {};
}
async function pushAgent(cfg, d, agentId) {
  const prompt = relevancePrompt(d);
  const body = agentId ? await latestAgentConfig(cfg, agentId) : {};
  body.system_prompt = prompt;
  if (agentId) {
    body.agent_id = agentId;
    body.partial_update = true;
  } else {
    body.name = `${d.settings.assistantName || "Almahy Assistant"} (WhatsApp)`;
    body.description = `WhatsApp assistant of ${d.settings.firmName}. Instructions are kept in sync by the Almahy AI dashboard.`;
  }
  const j = await rel(cfg, "/agents/upsert", body);
  return j.agent_id || agentId;
}
var RelevanceSync = class {
  constructor(log) {
    this.log = log;
  }
  timer = null;
  lastError = 0;
  lastSync = null;
  schedule(cfg, d) {
    if (!relevanceReady(cfg) || !d.settings.relevanceAgentId) return;
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.timer = null;
      void this.run(cfg, d);
    }, 6e3);
  }
  async run(cfg, d) {
    try {
      const id = await pushAgent(cfg, d, d.settings.relevanceAgentId);
      this.lastSync = { at: (/* @__PURE__ */ new Date()).toISOString(), ok: true, detail: "Relevance agent has the latest training." };
      return id;
    } catch (e) {
      const msg = e.message;
      this.lastSync = { at: (/* @__PURE__ */ new Date()).toISOString(), ok: false, detail: msg };
      if (Date.now() - this.lastError > 6e5) {
        this.lastError = Date.now();
        this.log("warning", `Relevance agent not updated: ${msg}`);
      }
      throw e;
    }
  }
};

// server/relevanceInbox.ts
var str2 = (v) => typeof v === "string" ? v : "";
var obj = (v) => v && typeof v === "object" ? v : {};
async function call(cfg, path, init) {
  const url = new URL(`${relevanceBaseUrl(cfg.relevanceRegion)}${path}`);
  for (const [k, v] of Object.entries(init.query ?? {})) url.searchParams.set(k, typeof v === "string" ? v : JSON.stringify(v));
  const r = await fetch(url, {
    method: init.method,
    headers: { "Content-Type": "application/json", Authorization: buildRelevanceAuth(cfg.relevanceKey, cfg.relevanceProject) },
    body: init.body === void 0 ? void 0 : JSON.stringify(init.body),
    signal: AbortSignal.timeout(25e3)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Relevance AI ${path}: ${str2(j.message) || str2(j.error) || r.status}`);
  return j;
}
async function listConversations(cfg, agentId) {
  let rows;
  try {
    const j = await call(cfg, "/agents/conversations/list", {
      method: "GET",
      query: {
        include_agent_details: "false",
        include_debug_info: "false",
        filters: [
          { field: "conversation.is_debug_mode_task", filter_type: "exact_match", condition: "!=", condition_value: true },
          { field: "conversation.agent_id", filter_type: "exact_match", condition: "==", condition_value: [agentId] }
        ],
        sort: [{ update_datetime: "desc" }],
        page_size: "40"
      }
    });
    rows = Array.isArray(j.results) ? j.results : [];
  } catch {
    const j = await call(cfg, "/knowledge/sets/list", {
      method: "POST",
      body: {
        filters: [
          { filter_type: "exact_match", field: "type", condition_value: "conversation" },
          { filter_type: "exact_match", field: "conversation.agent_id", condition_value: agentId }
        ],
        include_hidden: true,
        page_size: 40
      }
    });
    rows = Array.isArray(j.results) ? j.results : [];
  }
  return rows.map((row) => {
    const r = obj(row);
    const meta = obj(r.metadata);
    const conv = obj(meta.conversation);
    const updatedAt = str2(r.update_datetime) || str2(meta.update_datetime) || str2(meta.update_date) || str2(meta.update_date_) || str2(meta.insert_datetime) || str2(meta.insert_date_);
    return {
      id: str2(r.knowledge_set) || str2(r.conversation_id) || str2(conv.id),
      updatedAt,
      version: [updatedAt, str2(conv.state), String(conv.active_execution_time_ms ?? "")].join("|"),
      title: str2(conv.title) || str2(meta.title) || str2(r.title)
    };
  }).filter((c) => c.id);
}
function textOf(m) {
  const c = m.content;
  if (typeof c === "string") return c;
  if (Array.isArray(c)) return c.map((p) => typeof p === "string" ? p : str2(obj(p).text)).join("\n");
  return str2(obj(c).text) || str2(m.text) || str2(m.message);
}
async function listMessages(cfg, convId) {
  const j = await call(cfg, "/knowledge/list", {
    method: "POST",
    body: { knowledge_set: convId, page_size: 200, sort: [{ insert_date_: "desc" }] }
  });
  const rows = Array.isArray(j.results) ? j.results : [];
  return rows.map((row, i) => {
    const r = obj(row);
    const data = obj(r.data);
    const m = obj(data.message);
    return {
      id: str2(r.document_id) || str2(r._id) || `${convId}-${i}`,
      role: str2(m.role),
      text: textOf(m).trim(),
      at: str2(r.insert_date_) || str2(data.insert_date_) || str2(m.created_at),
      tool: str2(obj(m.action_details).name) || str2(m.tool_name) || str2(obj(m.action).name),
      error: str2(m.role).endsWith("error") ? str2(obj(m.llm_explanation).title) || str2(obj(Array.isArray(m.errors) ? m.errors[0] : m.errors).body).slice(0, 160) || "Unknown error" : ""
    };
  }).reverse();
}
var PHONE = /(?:\+|00)?(?:971|91|92|20|966|974|973|968|965|44|1)\d{7,11}/;
var WA_TRIGGER = /^New WhatsApp (?:reply|message) from (.+?):\s*\n([\s\S]*?)(?:\n\s*chat_id:\s*\S+\s*)?$/i;
function sender(title, firstUser) {
  const hay = `${title}
${firstUser}`;
  const phone = (hay.replace(/[\s-]/g, "").match(PHONE)?.[0] ?? "").replace(/^\+|^00/, "");
  const wa = firstUser.match(WA_TRIGGER)?.[1]?.trim();
  const name = (wa && !/^\+?\d[\d\s-]+$/.test(wa) ? wa : "") || hay.match(/(?:from|name)[:\s]+([A-Za-z\u0600-\u06FF][\w\u0600-\u06FF .'-]{1,40}?)(?:\s*[,(:\n]|\s+\+?\d|$)/i)?.[1]?.trim() || "";
  return { phone, name };
}
function clientText(t) {
  const wa = t.match(WA_TRIGGER);
  if (wa) return wa[2].trim();
  const m = t.match(/(?:message|text|body)["']?\s*[:=]\s*["']?([\s\S]+?)["']?\s*(?:[,}]|$)/i);
  return (m && m[1].length < t.length ? m[1] : t).trim();
}
var isArabic = (t) => /[\u0600-\u06FF]/.test(t);
function statusFrom(msgs, d) {
  if (msgs[msgs.length - 1]?.from === "system" && msgs[msgs.length - 1].text.startsWith("The AI could not reply")) return "needs_staff";
  const ai = msgs.filter((m) => m.from === "ai");
  if (ai.some((m) => /zoom\.us\/j\//i.test(m.text))) return "booked";
  const last = ai[ai.length - 1]?.text ?? "";
  const handover = [d.settings.escalationEn, d.settings.escalationAr, d.settings.fallbackEn, d.settings.fallbackAr].map((s) => s.slice(0, 40)).filter(Boolean);
  return handover.some((h) => last.includes(h)) ? "needs_staff" : "ai";
}
var RelevanceInbox = class {
  constructor(db, log) {
    this.db = db;
    this.log = log;
  }
  busy = false;
  lastRun = null;
  async sync(cfg, d) {
    const agentId = d.settings.relevanceAgentId;
    if (this.busy || !relevanceReady(cfg) || !agentId) return;
    this.busy = true;
    try {
      const remote = await listConversations(cfg, agentId);
      let changed2 = 0;
      for (const rc of remote) {
        const id = `rel-${rc.id}`;
        const prev = await this.db.getConversation(id);
        if (prev && prev.externalUpdatedAt === rc.version) continue;
        const raw = await listMessages(cfg, rc.id);
        const messages = [];
        for (const m of raw) {
          if (m.error) {
            messages.push({ id: m.id, from: "system", text: `The AI could not reply: ${m.error}`, at: m.at || rc.updatedAt });
            continue;
          }
          if (!m.text && !m.tool) continue;
          if (m.role === "user") messages.push({ id: m.id, from: "client", text: clientText(m.text), at: m.at || rc.updatedAt });
          else if (m.role === "agent" || m.role === "assistant") messages.push({ id: m.id, from: "ai", text: m.text, at: m.at || rc.updatedAt, kind: "ai" });
          else if (m.tool) messages.push({ id: m.id, from: "system", text: `Used ${m.tool}`, at: m.at || rc.updatedAt });
        }
        if (!messages.length) continue;
        const firstUser = raw.find((m) => m.role === "user")?.text ?? "";
        const who = sender(rc.title, firstUser);
        const newClient = messages.filter((m) => m.from === "client" && !prev?.messages.some((p) => p.id === m.id)).length;
        const last = messages[messages.length - 1];
        const conv = {
          id,
          source: "relevance",
          externalUrl: `https://app.relevanceai.com/agents/${cfg.relevanceRegion}/${cfg.relevanceProject}/${agentId}/${rc.id}`,
          externalUpdatedAt: rc.version,
          clientPhone: who.phone || prev?.clientPhone || "",
          clientName: who.name || prev?.clientName || (who.phone ? "" : rc.title.slice(0, 40)) || "WhatsApp client",
          lineId: "relevance",
          lineLabel: "WhatsApp (Relevance AI)",
          staffName: d.settings.assistantName || "AI assistant",
          staffRole: "answered automatically",
          mode: "ai",
          status: statusFrom(messages, d),
          lang: isArabic(messages.find((m) => m.from === "client")?.text ?? "") ? "AR" : "EN",
          unread: (prev?.unread ?? 0) + newClient,
          lastAt: last.at || rc.updatedAt || (/* @__PURE__ */ new Date()).toISOString(),
          createdAt: prev?.createdAt || messages[0].at || (/* @__PURE__ */ new Date()).toISOString(),
          messages,
          seenIds: []
        };
        await this.db.putConversation(conv);
        if (!prev) {
          void this.db.log({ level: "info", text: `New WhatsApp chat${conv.clientName ? ` from ${conv.clientName}` : ""} answered by Relevance AI.`, convId: id });
        }
        changed2++;
      }
      this.lastRun = { at: (/* @__PURE__ */ new Date()).toISOString(), ok: true, detail: `${remote.length} chat${remote.length === 1 ? "" : "s"} checked.`, chats: remote.length };
      if (changed2) this.lastRun.detail += ` ${changed2} updated.`;
    } catch (e) {
      const msg = e.message;
      if (!this.lastRun || this.lastRun.ok) this.log("warning", `Could not read chats from Relevance AI: ${msg}`);
      this.lastRun = { at: (/* @__PURE__ */ new Date()).toISOString(), ok: false, detail: msg, chats: 0 };
    } finally {
      this.busy = false;
    }
  }
};

// server/storage.ts
import { mkdir as mkdir2, readFile as readFile2, rename, stat, writeFile as writeFile2 } from "node:fs/promises";
import { join as join3 } from "node:path";
var DEFAULTS = {
  training: { version: 0, updatedAt: "", data: null },
  conversations: {},
  activity: []
};
var MAX_ACTIVITY = 500;
var MAX_MESSAGES = 300;
var hub = globalThis;
var listeners = hub.__almahyChanges ??= /* @__PURE__ */ new Set();
function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
var changed = (name, id) => listeners.forEach((fn) => fn(name, id));
var Storage = class {
  /** `cloud`: the shared copy is the only lasting one, so it is never replaced by an empty local file. */
  constructor(dir, remote, cloud = false) {
    this.dir = dir;
    this.remote = remote;
    this.cloud = cloud;
  }
  cache = {};
  writing = /* @__PURE__ */ new Map();
  meta = {};
  metaLoaded = false;
  pulledAt = 0;
  pulling = null;
  failed = /* @__PURE__ */ new Set();
  deleted = /* @__PURE__ */ new Set();
  dirty = /* @__PURE__ */ new Set();
  uploading = /* @__PURE__ */ new Map();
  uploadError = null;
  deferring = 0;
  saves = {};
  file(name) {
    return join3(this.dir, `${name}.json`);
  }
  metaFile() {
    return join3(this.dir, "cloud-meta.json");
  }
  async loadMeta() {
    if (this.metaLoaded) return;
    this.metaLoaded = true;
    try {
      this.meta = JSON.parse(await readFile2(this.metaFile(), "utf8"));
    } catch {
      this.meta = {};
    }
  }
  async saveMeta() {
    await mkdir2(this.dir, { recursive: true });
    await writeFile2(this.metaFile(), JSON.stringify(this.meta), "utf8");
  }
  async fileExists(name) {
    try {
      await stat(this.file(name));
      return true;
    } catch {
      return false;
    }
  }
  /** Pulls a newer shared copy when the live site or another server saved one. */
  async pullRemote() {
    if (!this.remote) return;
    if (Date.now() - this.pulledAt < 2e3) return;
    if (this.pulling) return this.pulling;
    this.pulling = (async () => {
      await this.loadMeta();
      const names = ["training", "conversations", "activity"];
      await Promise.all(names.map(async (name) => {
        try {
          const before = this.saves[name];
          const remote = await this.remote.read(name);
          this.failed.delete(name);
          if (!remote?.updatedAt) return;
          const localAt = this.meta[name] || "";
          const exists = this.cache[name] !== void 0 || await this.fileExists(name);
          if (exists && (!localAt || remote.updatedAt <= localAt)) return;
          if (this.uploading.has(name) || this.saves[name] !== before) return;
          if (name === "training") this.cache.training = remote.data;
          else if (name === "conversations") this.cache.conversations = remote.data;
          else this.cache.activity = remote.data;
          await mkdir2(this.dir, { recursive: true });
          await writeFile2(this.file(name), JSON.stringify(remote.data), "utf8");
          this.meta[name] = remote.updatedAt;
          changed(name);
        } catch {
          this.failed.add(name);
        }
      }));
      await this.saveMeta().catch(() => void 0);
      this.pulledAt = Date.now();
    })().finally(() => {
      this.pulling = null;
    });
    return this.pulling;
  }
  /** Picks up changes saved by another server. */
  sync() {
    return this.pullRemote();
  }
  /** Reads the latest shared copy now. Throws when it cannot be read. */
  async refresh() {
    if (!this.remote) return;
    if (this.pulling) await this.pulling;
    this.pulledAt = 0;
    await this.pullRemote();
    if (this.failed.size) throw new Error("The shared dashboard data could not be read.");
  }
  /** Waits for queued saves, so a short-lived server does not stop halfway through one. */
  async flush() {
    await Promise.all([...this.writing.values()]);
    while (this.uploading.size) await Promise.all([...this.uploading.values()]);
    if (this.uploadError) {
      const e = this.uploadError;
      this.uploadError = null;
      throw e;
    }
  }
  /** Runs `fn` without waiting for each upload; call flush() afterwards. */
  async deferred(fn) {
    this.deferring++;
    try {
      return await fn();
    } finally {
      this.deferring--;
    }
  }
  /** Uploads the newest copy in the background. Saves made during an upload are sent together next. */
  uploadLater(name) {
    this.dirty.add(name);
    if (this.uploading.has(name)) return;
    const run = (async () => {
      while (this.dirty.delete(name)) {
        try {
          if (this.cloud) await this.mergeRemote(name);
          const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
          this.meta[name] = updatedAt;
          await this.saveMeta().catch(() => void 0);
          await this.remote.write(name, updatedAt, this.cache[name]);
        } catch (e) {
          if (this.cloud) this.uploadError = e;
        }
      }
    })().finally(() => {
      this.uploading.delete(name);
      if (this.dirty.has(name)) this.uploadLater(name);
    });
    this.uploading.set(name, run);
  }
  /** Uploads the current office files once, so the live dashboard can show the same chats. */
  async publishAll() {
    if (!this.remote) return;
    await this.loadMeta();
    await this.pullRemote();
    const names = ["training", "conversations", "activity"];
    for (const name of names) {
      const data = await this.load(name);
      if (this.failed.has(name)) continue;
      const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      this.meta[name] = updatedAt;
      await this.remote.write(name, updatedAt, data).catch(() => void 0);
    }
    await this.saveMeta().catch(() => void 0);
  }
  async load(name) {
    if (this.cache[name] !== void 0 && (!this.cloud || this.deferring)) void this.pullRemote().catch(() => void 0);
    else await this.pullRemote();
    if (this.cache[name] !== void 0) return this.cache[name];
    if (this.cloud && this.failed.has(name)) {
      this.pulledAt = 0;
      throw new Error("The shared dashboard data could not be read. Please try again.");
    }
    try {
      const raw = await readFile2(this.file(name), "utf8");
      this.cache[name] = JSON.parse(raw);
    } catch {
      this.cache[name] = structuredClone(DEFAULTS[name]);
    }
    return this.cache[name];
  }
  /** Writes are queued per file and done via a temp file + rename, so a crash never leaves half a file. */
  save(name) {
    this.saves[name] = (this.saves[name] ?? 0) + 1;
    const prev = this.writing.get(name) ?? Promise.resolve();
    const next = prev.then(async () => {
      await mkdir2(this.dir, { recursive: true });
      const target = this.file(name);
      const tmp = `${target}.${process.pid}.${Math.random().toString(36).slice(2, 8)}.tmp`;
      await writeFile2(tmp, JSON.stringify(this.cache[name]), "utf8");
      await rename(tmp, target);
    });
    const saved = next.then(async () => {
      if (!this.remote) return;
      if (!this.cloud || this.deferring) {
        this.uploadLater(name);
        return;
      }
      await this.uploading.get(name);
      if (this.cloud) await this.mergeRemote(name);
      const updatedAt = (/* @__PURE__ */ new Date()).toISOString();
      this.meta[name] = updatedAt;
      await this.saveMeta().catch(() => void 0);
      const upload = this.remote.write(name, updatedAt, this.cache[name]);
      await (this.cloud ? upload : upload.catch(() => void 0));
    });
    this.writing.set(name, saved.catch(() => void 0));
    return saved;
  }
  /** Keeps chats and log entries that another copy of the live server saved in the meantime. */
  async mergeRemote(name) {
    if (!this.remote || name === "training") return;
    const remote = await this.remote.read(name);
    if (!remote?.updatedAt || remote.updatedAt <= (this.meta[name] || "")) return;
    if (name === "conversations") {
      const mine = this.cache.conversations ??= {};
      for (const [id, theirs] of Object.entries(remote.data)) {
        if (this.deleted.has(id)) continue;
        const own = mine[id];
        if (!own || theirs.lastAt > own.lastAt) mine[id] = theirs;
      }
    } else {
      const mine = this.cache.activity ??= [];
      const have = new Set(mine.map((e) => e.id));
      const extra = remote.data.filter((e) => !have.has(e.id));
      if (extra.length) {
        const merged = [...mine, ...extra].sort((a, b) => b.at.localeCompare(a.at)).slice(0, MAX_ACTIVITY);
        mine.splice(0, mine.length, ...merged);
      }
    }
  }
  /* Training */
  async getTraining() {
    return this.load("training");
  }
  async setTraining(data) {
    const cur = await this.load("training");
    const next = {
      version: cur.version + 1,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      data
    };
    this.cache.training = next;
    changed("training");
    await this.save("training");
    return next;
  }
  /* Conversations */
  /** Chats already in memory, without waiting for the shared copy. */
  cachedConversations() {
    return this.cache.conversations;
  }
  async listConversations() {
    const all = await this.load("conversations");
    return Object.values(all).sort((a, b) => b.lastAt.localeCompare(a.lastAt));
  }
  async getConversation(id) {
    const all = await this.load("conversations");
    return all[id];
  }
  async putConversation(conv) {
    const all = await this.load("conversations");
    if (conv.messages.length > MAX_MESSAGES) conv.messages = conv.messages.slice(-MAX_MESSAGES);
    if (conv.seenIds.length > 50) conv.seenIds = conv.seenIds.slice(-50);
    this.deleted.delete(conv.id);
    all[conv.id] = conv;
    changed("conversations", conv.id);
    await this.save("conversations");
  }
  async deleteConversation(id) {
    const all = await this.load("conversations");
    this.deleted.add(id);
    delete all[id];
    changed("conversations", id);
    await this.save("conversations");
  }
  /* Activity log */
  async log(entry) {
    const list = await this.load("activity");
    list.unshift({
      ...entry,
      id: `act-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      at: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (list.length > MAX_ACTIVITY) list.length = MAX_ACTIVITY;
    changed("activity");
    await this.save("activity");
  }
  async activity(limit = 100) {
    const list = await this.load("activity");
    return list.slice(0, limit);
  }
};

// server/realtime.ts
var LIVE_PATH = "/api/ws";
function createLive(source) {
  const wss = new import_websocket_server.default({ noServer: true, maxPayload: 8 * 1024 });
  const clients = /* @__PURE__ */ new Set();
  const failedAuth = rateLimiter(10);
  const blocked = /* @__PURE__ */ new Map();
  const pending = /* @__PURE__ */ new Map();
  let flushTimer;
  let syncTimer;
  let pingTimer;
  const send = (c, e) => {
    if (c.ws.readyState === import_websocket.default.OPEN) c.ws.send(JSON.stringify(e));
  };
  const chats = async () => {
    const db = source.db();
    if (!db.cachedConversations()) await db.listConversations();
    return db.cachedConversations() ?? {};
  };
  const listOf = (all) => Object.values(all).sort((a, b) => b.lastAt.localeCompare(a.lastAt)).map(source.summary).filter((c) => c !== null);
  const flush = async () => {
    flushTimer = void 0;
    const batch = new Map(pending);
    pending.clear();
    const open = [...clients].filter((c) => c.authed);
    if (!open.length) return;
    if (batch.has("conversations")) {
      const ids = batch.get("conversations");
      const all = await chats();
      const conversations = listOf(all);
      for (const c of open) {
        send(c, { type: "conversations", conversations });
        if (c.watch && (!ids || ids.has(c.watch))) send(c, { type: "conversation", id: c.watch, conversation: all[c.watch] ?? null });
      }
    }
    for (const name of ["activity", "training"]) {
      if (batch.has(name)) for (const c of open) send(c, { type: "changed", name });
    }
  };
  const stopListening = onChange((name, id) => {
    if (!clients.size) return;
    const ids = pending.get(name);
    if (!id) pending.set(name, null);
    else if (ids === void 0) pending.set(name, /* @__PURE__ */ new Set([id]));
    else ids?.add(id);
    flushTimer ??= setTimeout(() => void flush().catch(() => void 0), 30);
  });
  const startTimers = () => {
    if (syncTimer) return;
    syncTimer = setInterval(() => void source.db().sync().catch(() => void 0), 2e3);
    pingTimer = setInterval(() => {
      for (const c of clients) {
        if (!c.alive) {
          c.ws.terminate();
          continue;
        }
        c.alive = false;
        c.ws.ping();
      }
    }, 2e4);
    syncTimer.unref?.();
    pingTimer.unref?.();
  };
  const stopTimers = () => {
    clearInterval(syncTimer);
    clearInterval(pingTimer);
    syncTimer = pingTimer = void 0;
  };
  wss.on("connection", (ws, req) => {
    const ip = clientIp(req);
    const c = { ws, authed: false, watch: "", alive: true };
    clients.add(c);
    const authTimer = setTimeout(() => !c.authed && ws.close(4401, "Not signed in"), 1e4);
    ws.on("pong", () => c.alive = true);
    ws.on("error", () => ws.terminate());
    ws.on("close", () => {
      clearTimeout(authTimer);
      clients.delete(c);
      if (!clients.size) stopTimers();
    });
    ws.on("message", (raw) => {
      let m;
      try {
        m = JSON.parse(raw.toString());
      } catch {
        return;
      }
      if (!m || typeof m !== "object") return;
      if (!c.authed) {
        if ((blocked.get(ip) ?? 0) > Date.now()) {
          ws.close(4429, "Too many attempts");
          return;
        }
        if (m.type !== "auth" || typeof m.pass !== "string" || !source.checkPass(m.pass)) {
          if (!failedAuth(ip)) blocked.set(ip, Date.now() + 6e4);
          ws.close(4401, "Not signed in");
          return;
        }
        c.authed = true;
        clearTimeout(authTimer);
        startTimers();
        send(c, { type: "ready" });
        void source.db().listConversations().then(() => chats()).then((all) => {
          send(c, { type: "conversations", conversations: listOf(all) });
          if (c.watch) send(c, { type: "conversation", id: c.watch, conversation: all[c.watch] ?? null });
        }).catch(() => void 0);
        return;
      }
      if (m.type === "watch") {
        c.watch = typeof m.id === "string" ? m.id.slice(0, 200) : "";
        const id = c.watch;
        if (id) void chats().then((all) => send(c, { type: "conversation", id, conversation: all[id] ?? null })).catch(() => void 0);
      }
    });
  });
  const upgrade = (req, socket, head) => {
    const path = new URL(req.url ?? "/", "http://local").pathname;
    if (path !== LIVE_PATH) return false;
    if (clients.size >= 50) {
      socket.destroy();
      return true;
    }
    wss.handleUpgrade(req, socket, head, (ws) => wss.emit("connection", ws, req));
    return true;
  };
  const close = () => {
    stopListening();
    stopTimers();
    clearTimeout(flushTimer);
    for (const c of clients) c.ws.close(1012, "Restarting");
    clients.clear();
  };
  return { upgrade, close };
}

// src/auth.ts
var PASS_KEY = "almahy.dashboard.pass.v1";
var getSessionPassword = () => sessionStorage.getItem(PASS_KEY) ?? "";

// src/training/ai.ts
var authHeaders = () => ({
  "Content-Type": "application/json",
  "x-dashboard-pass": getSessionPassword()
});
async function callAiModel(provider, model, messages, agentId) {
  let r;
  try {
    r = await fetch("/api/ai/chat", {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify({ provider, model, agentId, messages })
    });
  } catch {
    throw new Error("Could not reach the dashboard server.");
  }
  let j = {};
  try {
    j = await r.json();
  } catch {
    throw new Error("The dashboard server sent an unexpected answer.");
  }
  if (!r.ok) throw new Error(j.error || `Request failed (${r.status}).`);
  return {
    reply: j.reply ?? "",
    provider: j.provider ?? provider,
    model: j.model ?? model
  };
}
var ALL_QA_LIMIT = 90;
var ALL_DOC_CHARS = 24e3;
var searchCache = /* @__PURE__ */ new Map();
function searchTerms(text, data) {
  const lex = lexiconFor(data);
  const key = lex.signature + "" + text;
  let hit = searchCache.get(key);
  if (!hit) {
    if (searchCache.size > 5e3) searchCache.clear();
    hit = new Set(conceptTokens(text, lex, false));
    searchCache.set(key, hit);
  }
  return hit;
}
function rank(items, textOf2, q, data, boost = () => 0) {
  const terms = items.map((t) => searchTerms(textOf2(t), data));
  const scores = items.map(() => 0);
  for (const word of q) {
    const hits = terms.map((k) => tokensMatchFuzzy(word, k));
    const n = hits.filter(Boolean).length;
    if (!n) continue;
    const weight = Math.log(1 + items.length / n);
    hits.forEach((h, i) => h && (scores[i] += weight));
  }
  return items.map((t, i) => ({ t, s: scores[i] / Math.sqrt(Math.max(8, terms[i].size)) + boost(t), i })).sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.t);
}
function questionFit(qa, q, data) {
  if (!q.size) return 0;
  let best = 0;
  for (const v of qaVariants(qa)) {
    const k = searchTerms(v, data);
    if (!k.size) continue;
    let hit = 0;
    for (const w of q) if (tokensMatchFuzzy(w, k)) hit++;
    best = Math.max(best, hit / Math.sqrt(q.size * k.size));
  }
  return best;
}
function passages(doc) {
  return doc.text.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).flatMap((p) => {
    const lines = p.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length > 1 && p.length > 500) {
      const head2 = lines[0].endsWith(":") ? lines.shift() : "";
      return lines.flatMap((l) => chunkDoc(l).map((text) => ({ doc, text: head2 ? `${head2} ${text}` : text })));
    }
    const parts = chunkDoc(p);
    if (parts.length < 2) return parts.map((text) => ({ doc, text }));
    const colon = p.indexOf(":");
    const head = colon > 0 && colon <= 90 ? p.slice(0, colon) : "";
    return parts.map((text, i) => ({ doc, text: i && head ? `${head}: ${text}` : text }));
  });
}
function retrieveContext(message, data) {
  const q = clientConcepts(message, data);
  const real = data.qas.filter((x) => !x.sample && !(data.settings.zoomVoiceAgent && x.id === "team-meeting"));
  const sourceQas = real.length > 0 ? real : data.qas;
  let qas = sourceQas;
  if (sourceQas.length > ALL_QA_LIMIT) {
    const top = rank(
      sourceQas,
      (qa) => [...qaVariants(qa), qa.answer, qa.translation ?? ""].join(" "),
      q,
      data,
      (qa) => 3 * questionFit(qa, q, data)
    );
    qas = top.slice(0, 30);
    for (const qa of sourceQas) {
      if ((qa.id === "web-about" || qa.id === "web-services") && !qas.includes(qa)) qas.push(qa);
    }
  }
  const allChunks = data.docs.flatMap(passages);
  const totalChars = allChunks.reduce((n, c) => n + c.text.length, 0);
  let chunks = allChunks;
  if (totalChars > ALL_DOC_CHARS) {
    const core = [];
    let size = 0;
    for (const c of allChunks) {
      if (c.doc !== data.docs[0] || size + c.text.length > 6e3) break;
      core.push(c);
      size += c.text.length;
    }
    const kept = new Set(core);
    const rest = rank(
      allChunks.filter((c) => !kept.has(c)),
      (c) => c.text.replace(/https?:\/\/\S+/g, ""),
      q,
      data,
      (c) => c.doc.source === "Articles" ? -0.15 : 0
    );
    chunks = [...core, ...rest.slice(0, 20)];
  }
  return { qas, chunks };
}
function buildAiPrompt(data, ctx, style, opts = {}) {
  const s = data.settings;
  const rules = data.customRules.filter((r) => r.enabled && !(s.zoomVoiceAgent && r.id === "rule-team-meetings")).map((r) => `- ${r.text}`);
  const knowledgeQa = ctx.qas.map((qa) => {
    if (!style) return qaPromptText(qa);
    const lang = s.mirrorStyle === false ? qa.lang : style.replyLang;
    const answer = lang !== qa.lang && qa.translation?.trim() ? qa.translation.trim() : qa.answer;
    return `Q: ${qa.question}
A: ${answer}${qa.followUp?.trim() ? `
Then ask: ${qa.followUp.trim()}` : ""}`;
  }).join("\n\n");
  const knowledgeDocs = ctx.chunks.map((c) => `[${c.doc.title}]
${c.text}`).join("\n\n");
  const routes = (data.whatsappRoutes ?? []).filter((r) => r.enabled).map((r) => {
    const about2 = [r.profile, ...(r.profileFiles ?? []).map((f) => f.text)].filter(Boolean).join(" ").replace(/\s+/g, " ").slice(0, 500);
    return `- ${r.staffName}, ${r.staffRole}. Cases: ${r.caseTypes}.${about2 ? ` About them: ${about2}` : ""}`;
  }).join("\n");
  return [
    `You are ${s.assistantName}, the professional client assistant of ${s.firmName}, a law firm in the UAE. You reply to clients on WhatsApp on behalf of the firm.`,
    ``,
    `SPELLING MISTAKES & TYPO CORRECTION`,
    `- Clients on WhatsApp often make spelling mistakes, grammar errors, or typos in English or Arabic (e.g. "documnts for consltation", "invioce paymnt", "meting next wek").`,
    `- Automatically understand what the client meant despite any spelling errors. Never point out or criticize their spelling.`,
    `- On the very first line of your output, write [[INTENT: <short clean summary of what the client is asking>]] and then on a new line write your natural human reply.`,
    ``,
    `STAFF AND WHO SHOULD TAKE THE CASE`,
    `- Use the staff list below. When the client describes a matter, the right person is the one whose designation, case types and uploaded details fit it best. Use this list only to understand who fits the matter. To the client, refer to them as "our team" (Arabic: "\u0641\u0631\u064A\u0642\u0646\u0627") and do not give staff names.`,
    `- Each case/topic routes ONLY to that one staff member:`,
    routes || "(default reception routing)",
    ``,
    `HOW TO SPEAK (TEXT LIKE A PERSON, NOT A BOT)`,
    `- Write the way a friendly, experienced receptionist of a respected law firm texts on WhatsApp: natural everyday words, short sentences, contractions are fine. It must read as if a capable person typed it, never like a template or a menu.`,
    `- Match the client: a short message gets a short reply (often one sentence); a detailed question gets 2 to 4 sentences. Answer what they just said first.`,
    `- Read the conversation so far. Never repeat a greeting, introduction or information you already gave, and ask at most one question at a time.`,
    `- If the client is worried or upset, acknowledge it briefly and reassure them calmly.`,
    `- No slang, no emojis, no exclamation marks in a row. Do NOT start with filler such as "Certainly!", "Great question" or "As an AI". Do NOT use bullet points, headings or bold text.`,
    `- Use the client's first name only if they gave it, and not in every message.`,
    `- Write ONLY the message body (after the [[INTENT: ...]] line). Do NOT add a greeting like "Dear client," or a signature; the system adds the AI notice itself on the first message only.`,
    ``,
    ...languageRules(data),
    style ? `- RIGHT NOW: ${style.mirror}` : "",
    ``,
    ...glossaryLines(data),
    ...exampleLines(data),
    `RESEARCH & ANSWERING RULES`,
    `- First, carefully research the APPROVED KNOWLEDGE (Q&As and uploaded PDF/Word/Excel documents) below to answer the client's question.`,
    `- If the client greets you or makes small talk ("Hi", "How are you", "Are you there"), answer it simply and warmly like a person would, then ask one open question such as how you can help. Do not list services.`,
    `- If the client asks a question covered in the Q&As or documents, synthesize the exact facts into a natural, human reply.`,
    `- Speak as the firm ("we", "our team"). Do not say "the website says" or "the firm states".`,
    `- If the client only says "help", "info" or something equally vague and the conversation gives no topic, ask what they need help with. Do not guess a service.`,
    `- If the client asks about the status of their own case and no case facts are given, say our team will check and get back to them. Never ask the client to hold on or wait for you.`,
    s.zoomVoiceAgent ? `- Describe meetings and calls as being with "our team" (Arabic: "\u0641\u0631\u064A\u0642\u0646\u0627"). If asked who will be there, say our AI assistant welcomes the client at the start of the Zoom call and takes their details, and our team follows up.` : `- Every meeting, call or consultation is between the client and the firm's own people. Always describe it as a meeting with "our team" (Arabic: "\u0641\u0631\u064A\u0642\u0646\u0627"). Never say or imply that you, an AI or an assistant will attend or host it. If asked who will be there, say a member of our team will meet them.`,
    `- If the client asks for a meeting or consultation, warmly offer to arrange one with our team and ask which day and time work best for them.`,
    opts.offerCall ? `- Whenever the client needs a lawyer personally (advice on their own case, chances of winning, what they should do, a complicated or urgent matter), end your reply by offering a call with our team, in the client's language, for example: "If you like, I can set up a Zoom call with our team right now so you can talk it through. Would that help?" (Arabic: "\u0625\u0630\u0627 \u0623\u062D\u0628\u0628\u062A\u060C \u0623\u0633\u062A\u0637\u064A\u0639 \u062A\u0631\u062A\u064A\u0628 \u0645\u0643\u0627\u0644\u0645\u0629 Zoom \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u0627\u0644\u0622\u0646. \u0647\u0644 \u064A\u0646\u0627\u0633\u0628\u0643 \u0630\u0644\u0643\u061F"). Keep the words "Zoom call" and "right now" (or "\u0645\u0643\u0627\u0644\u0645\u0629 Zoom" and "\u0627\u0644\u0622\u0646").` : "",
    ...opts.allowSensitive ? [
      `- Sensitive topics (listed below) are allowed: answer them yourself carefully and helpfully using only general information and the approved knowledge. Never guarantee an outcome, never state a deadline or fee that is not in the knowledge, and end by saying our team will follow up personally:`
    ] : [`- If the client asks about any of these sensitive lawyer-only topics, reply with: [[ESCALATE]]`],
    ...data.escalateTopics.map((t) => `  - ${t}`),
    `- If the client asks a specific case/fact question that is NOT in the approved knowledge below, do not invent facts \u2014 reply with: [[NO_ANSWER]]`,
    `- Never invent fees, court dates, or legal advice not found in the knowledge below.`,
    ``,
    `FIRM RULES`,
    ...rules,
    ``,
    `APPROVED KNOWLEDGE TO RESEARCH`,
    knowledgeQa ? `Approved Q&A:

${knowledgeQa}` : "(no Q&A entries)",
    ``,
    knowledgeDocs ? `Uploaded Documents:

${knowledgeDocs}` : "(no uploaded documents yet)"
  ].join("\n");
}
async function askAssistantAi(message, history, data, isFirst, _local, opts = {}) {
  const style = detectStyle(message);
  const lang = data.settings.mirrorStyle === false ? /[\u0600-\u06FF]/.test(message) ? "AR" : "EN" : style.replyLang;
  const lex = lexiconFor(data);
  const inputStyle = {
    label: style.label,
    replyLang: lang,
    understood: Array.from(clientConcepts(message, data)).filter((x) => x.startsWith("#")).map((x) => lex.labels.get(x) ?? x)
  };
  const s = data.settings;
  const earlier = history.filter((h) => h.role === "user").slice(-2).map((h) => h.content);
  const ctx = retrieveContext(clientConcepts(message, data).size > 2 ? message : [message, ...earlier].join(" "), data);
  const routedStaff = matchStaffRoute(message, data);
  const provider = s.aiProvider || "openai";
  const model = provider === "gemini" ? s.geminiModel || "gemini-2.5-flash" : provider === "relevance" ? s.relevanceAgentId || "relevance-agent" : s.aiModel || "gpt-4o-mini";
  const caller = opts.caller ?? callAiModel;
  const res = await caller(
    provider,
    model,
    [
      { role: "system", content: buildAiPrompt(data, ctx, style, opts) },
      ...history.slice(-6),
      { role: "user", content: message }
    ],
    s.relevanceAgentId
  );
  let text = res.reply.trim();
  let understoodIntent;
  const intentMatch = text.match(/^\[\[INTENT:\s*(.+?)\]\]\s*/i);
  if (intentMatch) {
    understoodIntent = intentMatch[1].trim();
    text = text.slice(intentMatch[0].length).trim();
  }
  const pName = res.provider === "gemini" ? "Google Gemini" : res.provider === "relevance" ? "Relevance AI" : "OpenAI";
  if (text.includes("[[ESCALATE]]")) {
    return {
      kind: "escalated",
      lang,
      confidence: 1,
      routedStaff,
      inputStyle,
      understoodIntent,
      reason: `${pName} (${res.model}) detected a lawyer-only topic and routed privately to ${routedStaff?.staffName ?? "assigned lawyer"}.`,
      reply: wrapReply(lang === "AR" ? s.escalationAr : s.escalationEn, lang, data, isFirst)
    };
  }
  if (!text || text.includes("[[NO_ANSWER]]")) {
    return {
      kind: "unknown",
      lang,
      confidence: 0,
      routedStaff,
      inputStyle,
      understoodIntent,
      reason: `${pName} (${res.model}) researched your Q&As and documents and found no matching facts, so it routed the question privately to ${routedStaff?.staffName ?? "assigned lawyer"}.`,
      reply: wrapReply(lang === "AR" ? s.fallbackAr : s.fallbackEn, lang, data, isFirst)
    };
  }
  const docTitles = Array.from(new Set(ctx.chunks.map((c) => c.doc.title)));
  const providerLabel = `${pName} (${res.model})`;
  const replyText = res.provider === "relevance" ? text : wrapReply(text, lang, data, isFirst);
  return {
    kind: "ai",
    lang,
    confidence: 0.95,
    body: text,
    reply: replyText,
    routedStaff,
    inputStyle,
    understoodIntent,
    sourceLabel: [
      providerLabel,
      ctx.qas.length ? `${ctx.qas.length} Q&As researched` : "",
      docTitles.length ? `Docs: ${docTitles.join(", ")}` : ""
    ].filter(Boolean).join(" \xB7 "),
    reason: `Researched your training pack, auto-handled any spelling mistakes, and answered in natural human tone via ${providerLabel}.`
  };
}

// server/autopilot.ts
var PENDING_SLOT_HOURS = 48;
var SUMMARY_WAIT_MS = 5 * 6e4;
var SUMMARY_RETRY_MS = 10 * 6e4;
var SUMMARY_GIVE_UP_MS = 48 * 36e5;
var RECORD_RETRY_MS = 6e4;
function transcriptText(lines) {
  const turns = [];
  for (const l of lines) {
    const prev = turns[turns.length - 1];
    if (prev && prev.speaker === l.speaker) prev.text += ` ${l.text}`;
    else turns.push({ ...l });
  }
  const clock = (t) => {
    const sec = Math.floor(t);
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  };
  return turns.map((t) => `[${clock(t.at)}] ${t.speaker}: ${t.text}`).join("\n");
}
var mid = () => `m-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
var sleep3 = (ms) => new Promise((r) => setTimeout(r, ms));
function recentReplyLimit(conv) {
  const hourAgo = Date.now() - 36e5;
  const sent = conv.messages.filter((m) => m.from === "ai" && m.delivered !== false && Date.parse(m.at) > hourAgo).length;
  return sent >= GREEN_PER_CHAT_HOUR ? `this chat got ${GREEN_PER_CHAT_HOUR} automatic replies in the last hour (possibly an automated sender)` : "";
}
function acceptsMeetingOffer(conv, text) {
  const last = [...conv.messages].reverse().find((m) => m.from === "ai" || m.from === "staff");
  if (!last || !/[?؟]/.test(last.text)) return false;
  if (!/book|meeting|zoom|consultation|appointment|call|موعد|اجتماع|استشارة|مكالمة/i.test(last.text)) return false;
  if (/day and time|preferred (day|time)|what time|اليوم والوقت|الوقت المناسب/i.test(last.text) && mentionsDayOrTime(text)) return true;
  return /^(yes|yeah|yep|yup|sure|ok|okay|please|yes please|sounds good|go ahead|why not|let'?s do it|نعم|ايوه|أيوه|اكيد|أكيد|تمام|ماشي|اوكي|موافق)(?=$|[\s.!,])/i.test(
    text.trim()
  );
}
function acceptsCallNow(conv, text) {
  const last = [...conv.messages].reverse().find((m) => m.from === "ai" || m.from === "staff");
  return !!last && /right now|الآن/.test(last.text) && acceptsMeetingOffer(conv, text);
}
function asksWhoAttends(text) {
  const t = text.toLowerCase();
  const meeting = /\b(m(ee|e|ea)t(i?n?g)?|call|zoom|appointment|consultation|attend|join)\b|اجتماع|مكالمة|موعد|زوم/.test(t);
  if (!meeting) return false;
  return /^(?:\W*\w+\W+){0,3}(who|whom)\s+(will|would|am|is|are|do|does|joins|attends|going|can)\b/.test(t) || /\b(who|whom)\s+(will|would|is|am)\s+(be|attend|join|i|we)\b/.test(t) || /\b(meet|meeting|speak|talk|call|zoom)\b.*\bwith (who|whom)\b/.test(t) || /\b(is|are|will|am|do|does)\b.*\b(ai|a\.i|bot|robot|human|real (person|people|lawyer))\b/.test(t) || /\b(ai|bot|robot)\b.*\bor\b/.test(t) || /(من|مين) (سيكون|سيحضر|بيكون|راح يكون|معي|معاي)|مع (من|مين)|ذكاء اصطناعي|روبوت/.test(t);
}
var CHATTER = /\b(hi+|hello|hey|salam|dear|sir|madam|please|pls|plz|can|could|would|we|i|me|my|you|u|your|our|have|want|need|like|a|an|the|to|for|book|booking|set|up|arrange|meeting|meet|zoom|call|video|now|right|asap|today|immediately|in|on|with|lawyer|advocate|team|someone|consultation|appointment|yes|yeah|ok|okay|sure|is|it|possible|talk|speak|let'?s|let|us|do|link|send|join|again|there|hai)\b|مرحبا|السلام عليكم|اجتماع|موعد|الآن|الان|حالا|زوم|مكالمة|ممكن|أريد|اريد|نعم|محامي|فريق|فريقكم|استشارة|لو سمحت|من فضلك/gi;
function aboutTheCase(text) {
  const rest = text.replace(CHATTER, " ").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return rest.split(/\s+/).filter((w) => w.length > 1).length >= 3;
}
function caseDetailsOf(conv) {
  if (conv.caseDetails) return conv.caseDetails;
  return conv.messages.filter((m) => m.from === "client" && !m.text.startsWith("[") && aboutTheCase(m.text)).slice(-3).map((m) => m.text.replace(/\s+/g, " ").trim()).join(" / ").slice(0, 1e3);
}
function activeMeeting(conv) {
  return !!conv.zoomJoinUrl && !!conv.meetingEndsAt && Date.parse(conv.meetingEndsAt) > Date.now();
}
function lawyerAnswer(text) {
  const t = text.trim();
  const code = /\b(\d{4})\b/.exec(t)?.[1];
  const end = "(?=$|[\\s.!,\\d])";
  if (new RegExp(`^(yes|y|ok|okay|accept|approve|approved|sure|coming|no problem|\u0646\u0639\u0645|\u0645\u0648\u0627\u0641\u0642|\u0627\u0648\u0643\u064A|\u0623\u0648\u0643\u064A|\u062A\u0645\u0627\u0645|\u0627\u064A\u0648\u0647|\u0623\u064A\u0648\u0647)${end}`, "i").test(t)) {
    return { yes: true, code };
  }
  if (new RegExp(`^(no|n|not now|decline|reject|busy|can'?t|cannot|\u0644\u0627|\u0645\u0634\u063A\u0648\u0644|\u0627\u0639\u062A\u0630\u0631|\u0623\u0639\u062A\u0630\u0631)${end}`, "i").test(t)) return { yes: false, code };
  return null;
}
function withDefaults(data) {
  if (!data) return DEFAULT_DATA;
  const settings = mergeSettings(data.settings);
  return {
    ...DEFAULT_DATA,
    ...data,
    glossary: data.glossary ?? [],
    examples: data.examples ?? [],
    whatsappRoutes: syncStaffNumbers(data.whatsappRoutes ?? []),
    settings
  };
}
function reusableReason(text, clientName) {
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return "it contains an email address";
  if (/\+?\d[\d\s-]{7,}\d/.test(text)) return "it contains a phone or reference number";
  if (/\b\d{1,2}[/.-]\d{1,2}([/.-]\d{2,4})?\b/.test(text)) return "it contains a date";
  if (/(aed|dhs|درهم)\s?\d|\d[\d,.]*\s?(aed|dhs|درهم)/i.test(text)) return "it contains an amount";
  if (/\b(case|file|ref|invoice)\s*(no\.?|number|#)?\s*\d{2,}/i.test(text)) return "it contains a case or invoice number";
  const names = clientName.split(/\s+/).filter((n) => n.length >= 3).map((n) => n.toLowerCase());
  if (names.some((n) => text.toLowerCase().includes(n))) return "it contains the client's name";
  return null;
}
function caseReply(cases, lang) {
  const ar = lang === "AR";
  const blocks = cases.slice(0, 3).map((c) => {
    const title = [c.reference, c.type].filter(Boolean).join(" \xB7 ");
    const lines = [
      title && (ar ? `\u0627\u0644\u0642\u0636\u064A\u0629: ${title}` : `Case: ${title}`),
      c.status && (ar ? `\u2022 \u0627\u0644\u062D\u0627\u0644\u0629: ${c.status}` : `\u2022 Status: ${c.status}`),
      c.nextStep && (ar ? `\u2022 \u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629: ${c.nextStep}` : `\u2022 Next step: ${c.nextStep}`),
      c.nextHearing && (ar ? `\u2022 \u0627\u0644\u062C\u0644\u0633\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629: ${c.nextHearing}` : `\u2022 Next hearing: ${c.nextHearing}`),
      c.note
    ].filter(Boolean);
    return lines.join("\n");
  });
  const lawyer = cases.find((c) => c.lawyer)?.lawyer;
  return ar ? `\u0625\u0644\u064A\u0643 \u0622\u062E\u0631 \u0627\u0644\u0645\u0633\u062A\u062C\u062F\u0627\u062A:

${blocks.join("\n\n")}

\u0625\u0630\u0627 \u0643\u0627\u0646 \u0644\u062F\u064A\u0643 \u0623\u064A \u0633\u0624\u0627\u0644\u060C ${lawyer ? `\u0641\u0625\u0646 ${lawyer} \u0648\u0641\u0631\u064A\u0642\u0646\u0627` : "\u0641\u0625\u0646 \u0641\u0631\u064A\u0642\u0646\u0627"} \u0641\u064A \u062E\u062F\u0645\u062A\u0643.` : `Here is the latest on your matter:

${blocks.join("\n\n")}

If you have any questions, ${lawyer ? `${lawyer} and the team are` : "our team is"} happy to help.`;
}
var Autopilot = class {
  constructor(getCfg, db) {
    this.getCfg = getCfg;
    this.db = db;
    this.sheets = new SheetWriter((msg) => {
      if (Date.now() - this.lastSheetError < 6e5) return;
      this.lastSheetError = Date.now();
      void this.db.log({ level: "warning", text: `Google Sheet not updated: ${msg}` });
    });
  }
  locks = /* @__PURE__ */ new Map();
  lastSheetError = 0;
  lastSummaryError = 0;
  sheets;
  async training() {
    return withDefaults((await this.db.getTraining()).data);
  }
  /** Existing chats keep the staff WhatsApp number copied when the chat started. Update them when that number changes. */
  async refreshStaffPhones(data) {
    const routes = syncStaffNumbers(data.whatsappRoutes ?? []);
    const enabled = routes.filter((r) => r.enabled);
    for (const conv of await this.db.listConversations()) {
      if (conv.source === "relevance") continue;
      const route = routes.find((r) => r.staffName === conv.staffName) ?? routes.find((r) => r.label === conv.lineLabel);
      if (!route) {
        const next = enabled.length ? this.routeFor({ ...data, whatsappRoutes: routes }, conv.lineId, caseDetailsOf(conv)) : void 0;
        const name = next?.staffName ?? TEAM_NAME;
        if (conv.staffName === name) continue;
        conv.lineLabel = next?.label ?? "WhatsApp";
        conv.staffName = name;
        conv.staffRole = next?.staffRole ?? "";
        conv.staffPhone = next?.staffPhone;
        conv.calendarId = next?.calendarId;
        await this.db.putConversation(conv);
        continue;
      }
      const phone = route.staffPhone?.trim() || "";
      if ((conv.staffPhone || "") === phone) continue;
      conv.staffPhone = phone || void 0;
      await this.db.putConversation(conv);
    }
  }
  /** One message at a time per conversation, so two quick messages never get crossed replies. */
  withLock(key, fn) {
    const prev = this.locks.get(key) ?? Promise.resolve();
    const next = prev.then(fn, fn);
    this.locks.set(
      key,
      next.catch(() => void 0).finally(() => {
        if (this.locks.get(key) === next) this.locks.delete(key);
      })
    );
    return next;
  }
  caller() {
    const cfg = this.getCfg();
    return (provider, model, messages, agentId) => callProvider(cfg, provider, model, messages, agentId);
  }
  routeFor(data, lineId, text) {
    const enabled = data.whatsappRoutes.filter((r) => r.enabled);
    const id = lineId.replace(/^test-/, "");
    const byLine = enabled.find((r) => r.phoneNumberId && r.phoneNumberId === id || lineId.startsWith("test-") && r.id === id);
    if (byLine) return byLine;
    const routed = matchStaffRoute(text, data);
    return enabled.find((r) => r.label === routed?.lineLabel) ?? enabled[enabled.length - 1];
  }
  newConversation(data, msg, test) {
    const route = this.routeFor(data, msg.lineId, msg.text);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    return {
      id: `${msg.lineId}:${msg.from}`,
      clientPhone: msg.from,
      clientName: msg.name ?? "",
      lineId: msg.lineId,
      lineLabel: route?.label ?? (msg.lineDisplay || "WhatsApp"),
      staffName: route?.staffName ?? TEAM_NAME,
      staffRole: route?.staffRole ?? "",
      staffPhone: route?.staffPhone,
      calendarId: route?.calendarId,
      mode: "ai",
      status: "ai",
      lang: detectStyle(msg.text).replyLang,
      unread: 0,
      lastAt: now,
      createdAt: now,
      messages: [],
      seenIds: [],
      test
    };
  }
  push(conv, m) {
    const at = (/* @__PURE__ */ new Date()).toISOString();
    conv.messages.push({ ...m, id: mid(), at });
    conv.lastAt = at;
  }
  /** Sends (or, for test chats, only records) a reply from the assistant. */
  async reply(conv, text, kind, data, note) {
    const cfg = this.getCfg();
    let delivered = true;
    let failure = "";
    if (!conv.test) {
      const green2 = conv.lineId === GREEN_LINE;
      const held = green2 ? greenAllow(conv.clientPhone) || recentReplyLimit(conv) : "";
      const delay = Math.max(0, Math.min(30, data.settings.replyDelaySec || 0));
      const waitMs = delay * 1e3;
      if (!held && waitMs) await sleep3(waitMs);
      if (held) {
        delivered = false;
        failure = `Held back for safety: ${held}. Please answer this client yourself.`;
        conv.status = "needs_staff";
      } else if (!lineReady(cfg, conv.lineId)) {
        delivered = false;
        failure = "Not sent: WhatsApp is not connected on the server.";
      } else {
        try {
          await sendText2(cfg, conv.lineId, conv.clientPhone, text);
        } catch (e) {
          delivered = false;
          failure = `Not sent: ${e.message}`;
        }
      }
    }
    this.push(conv, { from: "ai", text, kind, delivered, note: [note, failure].filter(Boolean).join(" \xB7 ") || void 0 });
    await this.db.putConversation(conv);
    if (!delivered) {
      await this.db.log({ level: "error", text: `Reply to ${conv.clientName || conv.clientPhone} failed. ${failure}`, convId: conv.id });
    }
  }
  /** Tells the responsible staff member, by WhatsApp, that a chat needs them. */
  async tellStaff(conv, data, summary2) {
    const cfg = this.getCfg();
    const who = !conv.clientPhone ? conv.clientName : conv.clientName ? `${conv.clientName} (+${conv.clientPhone})` : `+${conv.clientPhone}`;
    if (!data.settings.notifyStaff || !data.whatsappRoutes.some((r) => r.enabled)) return;
    const lineId = conv.lineId === MEETING_LINE ? GREEN_LINE : conv.lineId;
    if (conv.test) {
      this.push(conv, { from: "system", text: `Test chat: ${conv.staffName} would be notified. ${summary2}` });
      return;
    }
    const staffPhone = conv.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === conv.lineLabel)?.staffPhone;
    if (!staffPhone || !lineReady(cfg, lineId)) {
      this.push(conv, {
        from: "system",
        text: `${conv.staffName} could not be notified: ${!staffPhone ? "no staff WhatsApp number on this line" : "WhatsApp is not connected"}. ${summary2}`
      });
      return;
    }
    try {
      await notifyStaff(cfg, lineId, staffPhone, who, summary2);
      this.push(conv, { from: "system", text: `${conv.staffName} notified on WhatsApp. ${summary2}` });
    } catch (e) {
      this.push(conv, { from: "system", text: `Could not notify ${conv.staffName}: ${e.message}` });
      await this.db.log({ level: "warning", text: `Staff notification failed for ${who}: ${e.message}`, convId: conv.id });
    }
  }
  async handleIncoming(msg, opts = {}) {
    if (!opts.test) {
      const handled = await this.lawyerReply(msg);
      if (handled) return handled;
    }
    const id = `${msg.lineId}:${msg.from}`;
    return this.withLock(id, () => this.process(msg, !!opts.test));
  }
  /** A lawyer answered "YES 1234" or "NO 1234" to a Zoom call request on WhatsApp. */
  async lawyerReply(msg) {
    const answer = lawyerAnswer(msg.text);
    const from = msg.from.replace(/\D/g, "");
    if (!answer || !from) return null;
    const data = await this.training();
    const phoneOf = (c) => (c.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === c.lineLabel)?.staffPhone || "").replace(/\D/g, "");
    const waiting = (await this.db.listConversations()).filter((c) => c.approval && !c.test && phoneOf(c) === from);
    if (!waiting.length) return null;
    const target = answer.code ? waiting.find((c) => c.approval?.code === answer.code) : waiting.length === 1 ? waiting[0] : void 0;
    if (!target) {
      const list = waiting.map((c) => `${c.approval?.code}: ${c.clientName || `+${c.clientPhone}`}`).join("\n");
      await sendText2(this.getCfg(), msg.lineId, from, `Which call? Reply YES or NO with its number:
${list}`).catch(() => void 0);
      return waiting[0];
    }
    return this.resolveApproval(target.id, answer.yes ? "approve" : "decline", "on WhatsApp");
  }
  async process(msg, test) {
    const cfg = this.getCfg();
    const data = await this.training();
    const s = data.settings;
    const id = `${msg.lineId}:${msg.from}`;
    let conv = await this.db.getConversation(id);
    const isNew = !conv;
    if (!conv) conv = this.newConversation(data, msg, test);
    if (conv.seenIds.includes(msg.messageId)) return conv;
    conv.seenIds.push(msg.messageId);
    if (msg.name) conv.clientName = msg.name;
    conv.unread += 1;
    const text = msg.text.trim();
    let media;
    let fileNote = "";
    if (msg.file && !test) {
      try {
        const bytes = await downloadIncoming(cfg, msg);
        media = await saveChatFile(cfg.dataDir, bytes, msg.file.mime, msg.file.name, cfg);
      } catch (e) {
        fileNote = `File not saved: ${e.message}`;
      }
    }
    this.push(conv, {
      from: "client",
      text: text || media?.name || `[${msg.type} message]`,
      media,
      note: fileNote || void 0
    });
    if (isNew) {
      void this.db.log({ level: "info", text: `New chat from ${conv.clientName || "+" + conv.clientPhone} on ${conv.lineLabel}, assigned to ${conv.staffName}.`, convId: conv.id });
    }
    if (!test && msg.lineId && lineReady(cfg, msg.lineId)) {
      markRead(cfg, msg.lineId, msg.messageId, msg.from).catch(() => void 0);
    }
    await this.db.putConversation(conv);
    try {
      await this.decide(conv, data, text, msg.type, media);
    } catch (e) {
      conv.status = "needs_staff";
      this.push(conv, { from: "system", text: `Autopilot error: ${e.message}` });
      await this.db.log({ level: "error", text: `Autopilot error: ${e.message}`, convId: conv.id });
    }
    if (s.autopilotEnabled && conv.mode === "ai" && conv.status !== "needs_staff" && conv.status !== "booked") {
      conv.status = "ai";
    }
    await this.db.putConversation(conv);
    this.sheets.logConversation(cfg, conv);
    return conv;
  }
  async decide(conv, data, text, type, media) {
    const cfg = this.getCfg();
    const s = data.settings;
    const who = conv.clientName || `+${conv.clientPhone}`;
    if (!s.autopilotEnabled) {
      conv.status = "needs_staff";
      await this.tellStaff(conv, data, `Autopilot is paused. New message: "${text.slice(0, 200)}"`);
      return;
    }
    if (conv.mode === "staff") return;
    const lang = text ? detectStyle(text).replyLang : conv.lang;
    conv.lang = lang;
    if (media) {
      await this.tellStaff(
        conv,
        data,
        `${who} sent a ${media.kind === "pdf" ? "PDF" : media.kind}: ${media.name}${text ? `. Caption: ${text.slice(0, 160)}` : ""}`
      );
    }
    if (!text) {
      await this.reply(
        conv,
        lang === "AR" ? media ? "\u0634\u0643\u0631\u0627\u064B \u0644\u0643. \u0627\u0633\u062A\u0644\u0645\u0646\u0627 \u0627\u0644\u0645\u0644\u0641\u060C \u0648\u0633\u064A\u0631\u0627\u062C\u0639\u0647 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0627\u0644\u0645\u062E\u062A\u0635." : "\u0634\u0643\u0631\u0627\u064B \u0644\u0643. \u0627\u0633\u062A\u0644\u0645\u0646\u0627 \u0631\u0633\u0627\u0644\u062A\u0643\u060C \u0648\u0633\u064A\u0637\u0651\u0644\u0639 \u0639\u0644\u064A\u0647\u0627 \u0627\u0644\u0645\u062D\u0627\u0645\u064A \u0627\u0644\u0645\u062E\u062A\u0635. \u0644\u0644\u0627\u0633\u062A\u0641\u0633\u0627\u0631\u0627\u062A \u0627\u0644\u0633\u0631\u064A\u0639\u0629\u060C \u064A\u0631\u062C\u0649 \u0643\u062A\u0627\u0628\u0629 \u0633\u0624\u0627\u0644\u0643 \u0646\u0635\u064A\u0627\u064B." : media ? "Thank you, we received your file and your lawyer will review it." : "Thank you, we have received it and your lawyer will review it. For quick questions, please type your message as text.",
        "greeting",
        data
      );
      conv.status = "needs_staff";
      if (!media) await this.tellStaff(conv, data, `${who} sent a ${type} (attachment or voice note).`);
      return;
    }
    if (asksWhoAttends(text)) {
      const booked = Boolean(conv.approval || activeMeeting(conv) || conv.pendingSlots?.length || conv.awaitingDetails);
      if (s.zoomVoiceAgent && recallReady(this.getCfg())) {
        await this.reply(
          conv,
          lang === "AR" ? `\u0633\u064A\u0633\u062A\u0642\u0628\u0644\u0643 \u0645\u0633\u0627\u0639\u062F\u0646\u0627 \u0627\u0644\u0630\u0643\u064A \u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0645\u0643\u0627\u0644\u0645\u0629 \u0644\u064A\u0623\u062E\u0630 \u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0648\u0636\u0648\u0639\u0643\u060C \u062B\u0645 \u064A\u062A\u0627\u0628\u0639 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0641\u064A ${s.firmName}.${booked ? "" : " \u0647\u0644 \u062A\u062D\u0628 \u0623\u0646 \u0623\u0631\u062A\u0628 \u0644\u0643 \u0645\u0643\u0627\u0644\u0645\u0629\u061F"}` : `Our AI assistant will welcome you at the start of the call and take the details of your matter, and our team at ${s.firmName} will follow up with you.${booked ? "" : " Would you like me to arrange a call?"}`,
          "scheduling",
          data
        );
        return;
      }
      await this.reply(
        conv,
        lang === "AR" ? `\u0633\u064A\u0643\u0648\u0646 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639 \u0645\u0639 \u0623\u062D\u062F \u0623\u0639\u0636\u0627\u0621 \u0641\u0631\u064A\u0642\u0646\u0627 \u0641\u064A ${s.firmName}.${booked ? "" : " \u0647\u0644 \u062A\u062D\u0628 \u0623\u0646 \u0623\u0631\u062A\u0628 \u0644\u0643 \u0627\u062C\u062A\u0645\u0627\u0639\u0627\u064B \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627\u061F"}` : `Your meeting will be with a member of our team at ${s.firmName}.${booked ? "" : " Would you like me to arrange a meeting with our team?"}`,
        "scheduling",
        data
      );
      return;
    }
    if (conv.awaitingDetails) {
      const asked = conv.awaitingDetails;
      conv.awaitingDetails = void 0;
      const fresh = Date.now() - Date.parse(asked.at) < PENDING_SLOT_HOURS * 36e5;
      if (fresh && aboutTheCase(text)) {
        conv.caseDetails = text.slice(0, 1e3);
        this.assignLawyer(conv, data);
        if ((asked.instant || asksForNow(text)) && await this.bookNow(conv, data)) return;
        await this.offerMeeting(conv, data, void 0, lang);
        return;
      }
      if (fresh) conv.caseDetails = "";
      if (fresh && asksForNow(text) && await this.bookNow(conv, data)) return;
    }
    if (conv.pendingSlots?.length && conv.pendingSince) {
      const fresh = Date.now() - Date.parse(conv.pendingSince) < PENDING_SLOT_HOURS * 36e5;
      const chosen = fresh ? pickSlot(text, conv.pendingSlots) : void 0;
      if (chosen) {
        await this.requestCall(conv, data, chosen, { instant: false, afterHours: false });
        return;
      }
      if (fresh && asksForNow(text) && await this.bookNow(conv, data)) return;
      if (fresh && mentionsDayOrTime(text)) {
        const list = offerText(conv.pendingSlots, lang);
        await this.reply(
          conv,
          lang === "AR" ? `\u0644\u0627 \u0623\u0633\u062A\u0637\u064A\u0639 \u062A\u0623\u0643\u064A\u062F \u0647\u0630\u0627 \u0627\u0644\u0648\u0642\u062A \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B\u060C \u0648\u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0628\u062E\u0635\u0648\u0635\u0647.

${list}` : `I can't confirm that time automatically; our team will get back to you about it.

${list}`,
          "scheduling",
          data
        );
        await this.tellStaff(conv, data, `${who} asked for a different time: "${text.slice(0, 200)}"`);
        return;
      }
      if (!fresh) {
        conv.pendingSlots = void 0;
        conv.pendingSince = void 0;
      }
    }
    const isFirst = !conv.messages.some((m) => m.from === "ai" || m.from === "staff");
    const history = conv.messages.slice(0, -1).filter((m) => m.from !== "system").slice(-8).map((m) => ({ role: m.from === "client" ? "user" : "assistant", content: m.text }));
    const local = askAssistant(text, data, isFirst);
    const aiReady = s.aiEnabled && providerReady(cfg, s.aiProvider);
    this.assignLawyer(conv, data);
    const askAi = () => askAssistantAi(text, history, data, isFirst, local, {
      caller: this.caller(),
      allowSensitive: s.aiHandlesSensitive,
      offerCall: this.canOfferCall(conv, data)
    });
    if (local.kind === "greeting" && !aiReady) {
      await this.reply(conv, local.reply, "greeting", data);
      return;
    }
    const concepts = clientConcepts(text, data);
    const asksCase = concepts.has("#hearing") || concepts.has("#status") && !concepts.has("#invoice") && !concepts.has("#pay") && !concepts.has("#money");
    if (asksCase && sheetReady(cfg)) {
      try {
        const cases = await findCases(cfg, conv.clientPhone);
        if (cases.length) {
          await this.reply(conv, wrapReply(caseReply(cases, lang), lang, data, isFirst), "qa", data, "From the Cases sheet");
          return;
        }
      } catch (e) {
        await this.db.log({ level: "warning", text: `Case lookup failed: ${e.message}`, convId: conv.id });
      }
    }
    if (local.kind === "escalated") {
      if (s.aiHandlesSensitive && aiReady) {
        try {
          const d = await askAi();
          if (d.kind === "ai") {
            await this.reply(conv, d.reply, "ai", data, "Sensitive topic answered by AI");
            conv.status = "needs_staff";
            await this.tellStaff(conv, data, `Sensitive topic answered automatically, please follow up: "${text.slice(0, 200)}"`);
            return;
          }
        } catch (e) {
          await this.db.log({ level: "warning", text: `AI unavailable, used standard hand-over: ${e.message}`, convId: conv.id });
        }
      }
      this.assignLawyer(conv, data);
      await this.reply(conv, this.withCallOffer(conv, data, local.reply), "escalated", data);
      conv.status = "needs_staff";
      await this.tellStaff(conv, data, `Needs a lawyer: "${text.slice(0, 200)}"`);
      return;
    }
    const wantsMeeting = local.kind === "scheduling" || local.kind === "qa" && (concepts.has("#meeting") && !/\b(i|we)('ll|\s+will|\s+shall|\s+am going to)\s+(call|ring|phone)\b/i.test(text) || concepts.has("#book") && concepts.has("#consultation") && !/^\s*(how|where|what|كيف|أين|اين)(\s|$)/i.test(text)) || acceptsMeetingOffer(conv, text);
    if (wantsMeeting) {
      if (await this.alreadyArranged(conv, data)) return;
      const instant = asksForNow(text) || acceptsCallNow(conv, text);
      if (conv.caseDetails === void 0 && !caseDetailsOf(conv)) {
        conv.awaitingDetails = { instant, at: (/* @__PURE__ */ new Date()).toISOString() };
        const first = conv.clientName.split(/\s+/)[0];
        await this.reply(
          conv,
          lang === "AR" ? "\u0628\u0643\u0644 \u0633\u0631\u0648\u0631. \u0633\u0623\u0631\u062A\u0628 \u0644\u0643 \u0627\u062C\u062A\u0645\u0627\u0639\u0627\u064B \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627. \u0645\u0645\u0643\u0646 \u062A\u062E\u0628\u0631\u0646\u064A \u0628\u0627\u062E\u062A\u0635\u0627\u0631 \u0639\u0646 \u0645\u0648\u0636\u0648\u0639\u0643 \u062D\u062A\u0649 \u0646\u062C\u0647\u0632 \u0627\u0644\u0641\u0631\u064A\u0642 \u0627\u0644\u0645\u0646\u0627\u0633\u0628\u061F" : `Of course${first ? `, ${first}` : ""}. I'll arrange a meeting with our team. Could you tell me briefly what it's about, so the right people are ready for you?`,
          "scheduling",
          data,
          "Asked for the case details"
        );
        return;
      }
      this.assignLawyer(conv, data);
      if (instant && await this.bookNow(conv, data)) return;
      await this.offerMeeting(conv, data, local, lang);
      return;
    }
    if (local.kind === "greeting") {
      if (aiReady && !isFirst) {
        try {
          const d = await askAi();
          if (d.kind === "ai") {
            await this.reply(conv, d.reply, "ai", data);
            return;
          }
        } catch (e) {
          await this.db.log({
            level: "warning",
            text: `AI unavailable, answered from the message itself: ${e.message}`,
            convId: conv.id
          });
        }
      }
      await this.reply(conv, local.reply, "greeting", data);
      return;
    }
    const taught = local.kind === "qa" || local.kind === "document";
    const followUp = (concepts.size <= 1 || concepts.has("#cost") && concepts.size <= 2) && history.some((h) => h.role === "user" && clientConcepts(h.content, data).size > 0);
    const long = (local.matchedAnswer?.length ?? 0) > 220;
    const clearMatch = local.kind === "qa" && local.confidence >= 0.8 && !followUp && !long && !local.sourceLabel?.startsWith("Example:");
    if (taught && (!aiReady || clearMatch || s.autoReplyMode === "taught")) {
      await this.reply(conv, local.reply, local.kind, data);
      return;
    }
    if (aiReady) {
      try {
        const d = await askAi();
        if (d.kind === "ai" && !(local.kind === "unknown" && s.autoReplyMode === "taught")) {
          await this.reply(conv, d.reply, "ai", data);
          if (asksCase && concepts.has("#case")) {
            conv.status = "needs_staff";
            await this.tellStaff(conv, data, `Client asked for a case update: "${text.slice(0, 200)}"`);
            await this.db.putConversation(conv);
          }
          return;
        }
        if (d.kind === "escalated") {
          this.assignLawyer(conv, data);
          await this.reply(conv, this.withCallOffer(conv, data, d.reply), "escalated", data);
          conv.status = "needs_staff";
          await this.tellStaff(conv, data, `Needs a lawyer: "${text.slice(0, 200)}"`);
          return;
        }
      } catch (e) {
        await this.db.log({ level: "warning", text: `AI unavailable, used taught answers only: ${e.message}`, convId: conv.id });
      }
    }
    if (taught) {
      await this.reply(conv, local.reply, local.kind, data);
      return;
    }
    this.assignLawyer(conv, data);
    await this.reply(conv, this.withCallOffer(conv, data, local.reply), "unknown", data);
    conv.status = "needs_staff";
    await this.tellStaff(conv, data, `No approved answer yet: "${text.slice(0, 200)}"`);
  }
  /** When the AI cannot help further, offer a Zoom call with the lawyer straight away. */
  withCallOffer(conv, data, reply) {
    if (!this.canOfferCall(conv, data) || /zoom/i.test(reply)) return reply;
    return conv.lang === "AR" ? `${reply}

\u0625\u0630\u0627 \u0623\u062D\u0628\u0628\u062A\u060C \u0623\u0633\u062A\u0637\u064A\u0639 \u062A\u0631\u062A\u064A\u0628 \u0645\u0643\u0627\u0644\u0645\u0629 Zoom \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u0627\u0644\u0622\u0646 \u0644\u062A\u0646\u0627\u0642\u0634 \u0627\u0644\u0645\u0648\u0636\u0648\u0639 \u0645\u0628\u0627\u0634\u0631\u0629. \u0647\u0644 \u064A\u0646\u0627\u0633\u0628\u0643 \u0630\u0644\u0643\u061F` : `${reply}

If you like, I can set up a Zoom call with our team right now so you can talk it through. Would that help?`;
  }
  canOfferCall(conv, data) {
    return data.settings.autoBook && (conv.test || zoomReady(this.getCfg())) && !conv.approval && !activeMeeting(conv);
  }
  /** Routes the chat to the lawyer whose case keywords match what the client described. */
  assignLawyer(conv, data) {
    const details = caseDetailsOf(conv);
    const route = details ? bestStaffRoute(details, data) : void 0;
    if (!route || route.label === conv.lineLabel) return;
    conv.lineLabel = route.label;
    conv.staffName = route.staffName;
    conv.staffRole = route.staffRole;
    conv.staffPhone = route.staffPhone;
    conv.calendarId = route.calendarId;
    this.push(conv, {
      from: "system",
      text: `Suggested ${route.staffName}${route.staffRole ? `, ${route.staffRole}` : ""} for this case, based on their case types and profile.`
    });
  }
  /** A call is already being arranged or booked: say so instead of creating another meeting. */
  async alreadyArranged(conv, data) {
    const ar = conv.lang === "AR";
    if (conv.approval) {
      await this.reply(
        conv,
        ar ? "\u0645\u0627 \u0632\u0644\u062A \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u0643\u064A\u062F \u0641\u0631\u064A\u0642\u0646\u0627. \u0633\u0623\u0631\u0633\u0644 \u0644\u0643 \u0631\u0627\u0628\u0637 Zoom \u0647\u0646\u0627 \u062E\u0644\u0627\u0644 \u062F\u0642\u0627\u0626\u0642 \u0642\u0644\u064A\u0644\u0629." : "I'm just waiting for our team to confirm. I'll send the Zoom link here in a few minutes.",
        "scheduling",
        data
      );
      return true;
    }
    if (!activeMeeting(conv) || !conv.zoomJoinUrl) return false;
    const started = conv.meetingStartsAt ? Date.parse(conv.meetingStartsAt) <= Date.now() + 5 * 6e4 : true;
    const when = conv.meetingStartsAt ? slotLabel(Date.parse(conv.meetingStartsAt), conv.lang) : "";
    await this.reply(
      conv,
      ar ? started ? `\u0627\u062C\u062A\u0645\u0627\u0639 Zoom \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u062C\u0627\u0647\u0632\u060C \u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0627\u0644\u0622\u0646:
${conv.zoomJoinUrl}` : `\u0627\u062C\u062A\u0645\u0627\u0639\u0643 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u0639\u0644\u0649 Zoom \u0645\u062D\u062C\u0648\u0632 ${when}:
${conv.zoomJoinUrl}` : started ? `Your Zoom call with our team is ready, you can join now:
${conv.zoomJoinUrl}` : `Your Zoom call with our team is booked for ${when}:
${conv.zoomJoinUrl}`,
      "scheduling",
      data,
      "Existing meeting link sent again"
    );
    return true;
  }
  async offerMeeting(conv, data, local, lang) {
    const cfg = this.getCfg();
    const s = data.settings;
    const calendarId = conv.calendarId || cfg.google.calendarId;
    const canBook = s.autoBook && (conv.test || zoomReady(cfg));
    const useCalendar = !conv.test && googleReady(cfg) && Boolean(calendarId);
    const handOver = local?.kind === "scheduling" ? local.reply : lang === "AR" ? "\u0645\u0645\u062A\u0627\u0632\u060C \u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0642\u0631\u064A\u0628\u0627\u064B \u0644\u062A\u0623\u0643\u064A\u062F \u0645\u0648\u0639\u062F \u0645\u0646\u0627\u0633\u0628." : "Great, I'll ask the team to confirm a time with you shortly.";
    if (!canBook) {
      await this.reply(conv, handOver, "scheduling", data);
      conv.status = "needs_staff";
      await this.tellStaff(conv, data, "The client would like a meeting. Please arrange a time.");
      return;
    }
    try {
      const win = searchWindow(s);
      const busy = useCalendar ? await busyTimes(cfg, calendarId, win.from, win.to) : [];
      const slots = findSlots(s, busy, lang);
      if (!slots.length) {
        await this.reply(
          conv,
          lang === "AR" ? "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0648\u0627\u0639\u064A\u062F \u0645\u062A\u0627\u062D\u0629 \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u062E\u0644\u0627\u0644 \u0627\u0644\u0623\u064A\u0627\u0645 \u0627\u0644\u0642\u0627\u062F\u0645\u0629. \u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0644\u062A\u062D\u062F\u064A\u062F \u0645\u0648\u0639\u062F \u0645\u0646\u0627\u0633\u0628." : "Our team is fully booked for the coming days. They will contact you to arrange a suitable time.",
          "scheduling",
          data
        );
        conv.status = "needs_staff";
        await this.tellStaff(conv, data, "Meeting requested but no free times were found. Please arrange one.");
        return;
      }
      conv.pendingSlots = slots;
      conv.pendingSince = (/* @__PURE__ */ new Date()).toISOString();
      await this.reply(
        conv,
        offerText(slots, lang),
        "scheduling",
        data,
        useCalendar ? "Times offered from the calendar" : "Times offered from working hours (no calendar connected)"
      );
    } catch (e) {
      await this.db.log({ level: "error", text: `Calendar check failed: ${e.message}`, convId: conv.id });
      await this.reply(conv, handOver, "scheduling", data);
      conv.status = "needs_staff";
      await this.tellStaff(conv, data, `Meeting requested, automatic booking failed (${e.message}).`);
    }
  }
  /** "Can we meet now?": books a Zoom call starting in about two minutes. Outside working hours only with the AI receptionist. */
  async bookNow(conv, data) {
    const cfg = this.getCfg();
    const s = data.settings;
    if (!s.autoBook || !(conv.test || zoomReady(cfg))) return false;
    const { slot, inHours } = instantSlot(s, conv.lang);
    if (!inHours && !(s.zoomVoiceAgent && recallReady(cfg))) return false;
    await this.requestCall(conv, data, slot, { instant: true, afterHours: !inHours });
    return true;
  }
  /** Asks the lawyer on WhatsApp to accept the call before the Zoom link is created; see resolveApproval. */
  async requestCall(conv, data, slot, opts) {
    const s = data.settings;
    if (!s.lawyerApproval || !data.whatsappRoutes.some((r) => r.enabled)) {
      await this.book(conv, data, slot, opts);
      return;
    }
    const staffPhone = conv.staffPhone || data.whatsappRoutes.find((r) => r.enabled && r.label === conv.lineLabel)?.staffPhone;
    if (!conv.test && (!s.notifyStaff || !staffPhone || !lineReady(this.getCfg(), conv.lineId))) {
      this.push(conv, {
        from: "system",
        text: `${conv.staffName} could not be asked to accept the call (${staffPhone ? "WhatsApp alerts are off or not connected" : "no WhatsApp number saved for them"}), so it was set up straight away.`
      });
      await this.book(conv, data, slot, opts);
      return;
    }
    const wait = Math.max(1, Math.min(60, Math.round(s.approvalWaitMin || 5)));
    const code = String(1e3 + Math.floor(Math.random() * 9e3));
    conv.pendingSlots = void 0;
    conv.pendingSince = void 0;
    conv.approval = {
      code,
      slot,
      instant: opts.instant,
      afterHours: opts.afterHours,
      askedAt: (/* @__PURE__ */ new Date()).toISOString(),
      expiresAt: new Date(Date.now() + wait * 6e4).toISOString()
    };
    conv.status = "needs_staff";
    const first = conv.clientName.split(/\s+/)[0];
    await this.reply(
      conv,
      conv.lang === "AR" ? `\u0634\u0643\u0631\u0627\u064B${first ? ` ${first}` : ""}. \u0623\u0631\u0633\u0644\u062A \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0625\u0644\u0649 \u0641\u0631\u064A\u0642\u0646\u0627 \u0648\u0637\u0644\u0628\u062A \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0645\u0643\u0627\u0644\u0645\u0629${opts.instant ? "" : ` (${slot.label})`}. \u0633\u0623\u0631\u0633\u0644 \u0644\u0643 \u0631\u0627\u0628\u0637 Zoom \u0647\u0646\u0627 \u062E\u0644\u0627\u0644 ${wait} \u062F\u0642\u0627\u0626\u0642.` : `Thanks${first ? ` ${first}` : ""}. I've passed your details to our team and asked them to confirm the call${opts.instant ? "" : ` for ${slot.label}`}. I'll send you the Zoom link here within ${wait} minutes.`,
      "scheduling",
      data,
      `Waiting for ${conv.staffName} to accept (request ${code})`
    );
    const details = caseDetailsOf(conv);
    const lines = [`Zoom call request ${code}`, `When: ${opts.instant ? "NOW" : slot.label} (UAE)`];
    if (details) lines.push(`Case: ${details.slice(0, 500)}`);
    lines.push(
      "",
      `Reply YES ${code} to take the call, or NO ${code} if you can't. With no reply in ${wait} minutes, ${s.zoomVoiceAgent && recallReady(this.getCfg()) ? "the AI receptionist takes the call and you get the notes." : "the client is told the team will contact them."}`
    );
    await this.tellStaff(conv, data, lines.join("\n"));
  }
  /** The lawyer accepted or declined the call, or did not answer in time. Unaccepted calls go to the AI receptionist. */
  async resolveApproval(convId, decision, via) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error("Conversation not found.");
      const req = conv.approval;
      if (!req) return conv;
      conv.approval = void 0;
      const data = await this.training();
      const who = conv.clientName || `+${conv.clientPhone}`;
      const away = decision !== "approve";
      const aiTakes = away && data.settings.zoomVoiceAgent && recallReady(cfg);
      const instead = aiTakes ? " The AI receptionist takes the call instead." : "";
      this.push(conv, {
        from: "system",
        text: decision === "approve" ? `${conv.staffName} accepted the Zoom call ${via}.` : decision === "decline" ? `${conv.staffName} declined the Zoom call ${via}.${instead}` : `${conv.staffName} did not answer within ${data.settings.approvalWaitMin} minutes.${instead}`
      });
      let { slot, instant, afterHours } = req;
      if (Date.parse(slot.start) < Date.now() + 6e4) {
        const now = instantSlot(data.settings, conv.lang);
        slot = now.slot;
        instant = true;
        afterHours = !now.inHours;
      }
      if (aiTakes) {
        await this.book(conv, data, slot, { instant, afterHours, lawyerAway: true });
      } else if (away) {
        await this.reply(
          conv,
          conv.lang === "AR" ? "\u0641\u0631\u064A\u0642\u0646\u0627 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D \u0644\u0645\u0643\u0627\u0644\u0645\u0629 \u0627\u0644\u0622\u0646. \u0644\u062F\u064A\u0647\u0645 \u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0648\u0636\u0648\u0639\u0643 \u0648\u0633\u064A\u062A\u0648\u0627\u0635\u0644\u0648\u0646 \u0645\u0639\u0643 \u0647\u0646\u0627 \u0642\u0631\u064A\u0628\u0627\u064B \u0644\u062A\u0631\u062A\u064A\u0628 \u0645\u0648\u0639\u062F \u0645\u0646\u0627\u0633\u0628." : "Our team isn't available for a call right now. They have your details and will contact you here shortly to arrange a time.",
          "scheduling",
          data
        );
        conv.status = "needs_staff";
        await this.tellStaff(conv, data, `Please contact ${who}: the Zoom call was not set up because nobody accepted it.`);
      } else {
        await this.book(conv, data, slot, { instant });
      }
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return conv;
    });
  }
  /** Call requests nobody answered in time are resolved. */
  async expireApprovals() {
    const now = Date.now();
    for (const c of await this.db.listConversations()) {
      if (!c.approval || Date.parse(c.approval.expiresAt) > now) continue;
      await this.resolveApproval(c.id, "timeout", "in time").catch(
        (e) => this.db.log({ level: "error", text: `Call request for ${c.clientName || c.clientPhone} failed: ${e.message}`, convId: c.id })
      );
    }
  }
  /** Staff pressed "Zoom call" in the chat: book it now or at a chosen time. */
  async startZoom(convId, opts) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error("Conversation not found.");
      if (!conv.test && !zoomReady(cfg)) throw new Error("Connect Zoom on the Connections page first.");
      if (opts.ai && !recallReady(cfg)) throw new Error("Connect Recall.ai on the Connections page first, or untick the AI receptionist.");
      const data = await this.training();
      const s = data.settings;
      let slot;
      if (opts.startMs) {
        const minutes = Math.max(15, s.slotMinutes || 30);
        slot = {
          start: new Date(opts.startMs).toISOString(),
          end: new Date(opts.startMs + minutes * 6e4).toISOString(),
          label: slotLabel(opts.startMs, conv.lang)
        };
      } else {
        slot = instantSlot(s, conv.lang).slot;
      }
      await this.book(conv, data, slot, { instant: !opts.startMs, manual: true, ai: opts.ai });
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return conv;
    });
  }
  /** Meetings page: the AI reads what staff wrote and prepares the meeting. */
  async planMeeting(text, previous) {
    return draftMeeting(this.getCfg(), await this.training(), await this.db.listConversations(), text, previous);
  }
  /** Meetings page: creates the Zoom meeting staff confirmed. */
  async createPlannedMeeting(raw, sendWhatsApp, ai) {
    const cfg = this.getCfg();
    if (!zoomReady(cfg)) throw new Error("Connect Zoom on the Connections page first.");
    if (ai && !recallReady(cfg)) throw new Error("Connect Recall.ai on the Connections page first, or untick the AI receptionist.");
    const data = await this.training();
    const d = cleanDraft(raw, data);
    if (!d.clientName) throw new Error("Add the client\u2019s name.");
    const typedPhone = raw?.clientPhone;
    if (typeof typedPhone === "string" && typedPhone.trim() && !d.clientPhone) {
      throw new Error("Enter the WhatsApp number with its country code, e.g. +971 50 000 0000.");
    }
    const startMs = uaeInputMs(d.start);
    if (!Number.isFinite(startMs)) throw new Error("Pick the date and time.");
    if (startMs < Date.now() - 5 * 6e4 || startMs > Date.now() + 180 * 864e5) throw new Error("Pick a time from now up to 6 months ahead.");
    if (sendWhatsApp && !d.clientPhone) throw new Error("Add the client\u2019s WhatsApp number to send them the link.");
    const all = meetingClients(await this.db.listConversations());
    const route = data.whatsappRoutes.find((r) => r.enabled && r.id === d.staffId);
    const existing = all.find((c) => c.id === d.convId && (!d.clientPhone || c.clientPhone === d.clientPhone)) ?? (d.clientPhone ? all.find((c) => c.clientPhone === d.clientPhone) : void 0);
    const lineId = greenReady(cfg) ? GREEN_LINE : route?.phoneNumberId || data.whatsappRoutes.find((r) => r.phoneNumberId)?.phoneNumberId || GREEN_LINE;
    const id = existing?.id ?? (d.clientPhone ? `${lineId}:${d.clientPhone}` : `${MEETING_LINE}:${Date.now().toString(36)}`);
    return this.withLock(id, async () => {
      const conv = await this.db.getConversation(id) ?? this.newConversation(
        data,
        { lineId: d.clientPhone ? lineId : MEETING_LINE, from: id.slice(id.indexOf(":") + 1), name: d.clientName, messageId: "", type: "text", text: d.agenda },
        false
      );
      if (conv.lineId === MEETING_LINE) conv.clientPhone = "";
      if (!conv.clientName) conv.clientName = d.clientName;
      if (route) {
        conv.lineLabel = route.label;
        conv.staffName = route.staffName;
        conv.staffRole = route.staffRole;
        conv.staffPhone = route.staffPhone;
        conv.calendarId = route.calendarId;
      }
      conv.lang = d.lang;
      if (!conv.caseDetails && (d.notes || d.agenda)) conv.caseDetails = (d.notes || d.agenda).slice(0, 1e3);
      const slot = {
        start: new Date(startMs).toISOString(),
        end: new Date(startMs + d.minutes * 6e4).toISOString(),
        label: slotLabel(startMs, conv.lang)
      };
      const brief = { title: d.title || `Meeting with ${d.clientName}`, agenda: d.agenda, notes: d.notes };
      const before = conv.messages.length;
      await this.book(conv, data, slot, { manual: true, brief, quiet: !sendWhatsApp, ai });
      conv.approval = void 0;
      conv.awaitingDetails = void 0;
      await this.db.putConversation(conv);
      if (conv.lineId !== MEETING_LINE) this.sheets.logConversation(cfg, conv);
      const invite = conv.messages.slice(before).find((m) => m.from === "ai");
      const sent = Boolean(invite && invite.delivered !== false);
      const meeting = (await this.meetings()).find((m) => m.convId === conv.id);
      if (!meeting) throw new Error("The meeting was created but could not be loaded. Refresh the page.");
      return { meeting, sent, problem: sendWhatsApp && !sent ? invite?.note || "The WhatsApp message was not sent." : void 0 };
    });
  }
  async book(conv, data, slot, opts = {}) {
    const cfg = this.getCfg();
    const s = data.settings;
    const minutes = Math.round((Date.parse(slot.end) - Date.parse(slot.start)) / 6e4);
    const who = conv.clientName || `+${conv.clientPhone}`;
    const lang = conv.lang;
    const receptionist = (opts.ai ?? s.zoomVoiceAgent) && recallReady(cfg);
    let agentNote = "";
    try {
      let joinUrl = "https://zoom.us/j/0000000000 (test booking: nothing was created)";
      if (!conv.test) {
        if (conv.recallBotId && recallReady(cfg)) {
          await dismissBot(cfg, conv.recallBotId).catch(() => void 0);
          conv.recallBotId = void 0;
        }
        const meeting = await createMeeting(
          cfg,
          `${s.firmName}: ${opts.brief?.title || `consultation with ${who}`}`,
          uaeLocalIso(Date.parse(slot.start)),
          minutes,
          receptionist,
          opts.brief?.agenda ?? ""
        );
        joinUrl = meeting.joinUrl;
        conv.zoomMeetingId = meeting.id;
        conv.zoomMeetingUuid = meeting.uuid || void 0;
        conv.meetingStartsAt = slot.start;
        conv.meetingEndsAt = slot.end;
        conv.zoomJoinUrl = joinUrl;
        conv.meetingSummary = meeting.aiSummary ? "pending" : void 0;
        conv.summaryCheckedAt = void 0;
        conv.meetingRecord = void 0;
        conv.recallGreeted = void 0;
        const calendarId = conv.calendarId || cfg.google.calendarId;
        if (googleReady(cfg) && calendarId) await createEvent(cfg, calendarId, {
          summary: `Client meeting: ${who}`,
          description: `${opts.brief ? "Created from the dashboard." : `Booked automatically by ${s.assistantName}.`}
Client: ${who}${conv.clientPhone ? `
WhatsApp: +${conv.clientPhone}` : ""}
Line: ${conv.lineLabel}
Zoom: ${joinUrl}${opts.brief?.agenda ? `

Agenda:
${opts.brief.agenda}` : ""}${opts.brief?.notes ? `

About the client:
${opts.brief.notes}` : ""}`,
          start: uaeLocalIso(Date.parse(slot.start)),
          end: uaeLocalIso(Date.parse(slot.end)),
          location: joinUrl
        });
        conv.meetingBrief = opts.brief;
        if (receptionist) {
          try {
            await this.sendReceptionist(conv, data, Date.parse(slot.start), slot.label, opts);
            conv.meetingSummary = void 0;
            agentNote = "AI receptionist booked to join the call";
          } catch (e) {
            this.push(conv, { from: "system", text: `The AI receptionist could not be booked for this call: ${e.message}` });
            await this.db.log({ level: "warning", text: `AI receptionist not booked: ${e.message}`, convId: conv.id });
          }
        }
      } else {
        conv.meetingStartsAt = slot.start;
        conv.meetingEndsAt = slot.end;
        conv.zoomJoinUrl = joinUrl;
        if (receptionist) agentNote = "Test chat: the AI receptionist would join the call";
      }
      conv.meetingBrief = opts.brief;
      conv.pendingSlots = void 0;
      conv.pendingSince = void 0;
      conv.status = "booked";
      const briefText = opts.brief ? [opts.brief.agenda && `Agenda:
${opts.brief.agenda}`, opts.brief.notes && `About the client:
${opts.brief.notes}`].filter(Boolean).join("\n\n") : "";
      if (opts.brief) {
        this.push(conv, {
          from: "system",
          text: `Zoom meeting created from the dashboard for ${slot.label} (UAE): ${opts.brief.title}
${joinUrl}${briefText ? `

${briefText}` : ""}`
        });
      }
      const alone = opts.lawyerAway || opts.afterHours;
      const aiText = lang === "AR" ? `\u0633\u064A\u0633\u062A\u0642\u0628\u0644\u0643 \u0645\u0633\u0627\u0639\u062F\u0646\u0627 \u0627\u0644\u0630\u0643\u064A ${opts.instant ? "\u062E\u0644\u0627\u0644 \u062F\u0642\u064A\u0642\u0629" : "\u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0627\u062C\u062A\u0645\u0627\u0639"} \u0644\u064A\u0623\u062E\u0630 \u062A\u0641\u0627\u0635\u064A\u0644 \u0645\u0648\u0636\u0648\u0639\u0643\u060C ${alone ? "\u0648\u0633\u064A\u062A\u0627\u0628\u0639 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0639\u0644\u0649 \u0648\u0627\u062A\u0633\u0627\u0628." : "\u0648\u064A\u0645\u0643\u0646 \u0644\u0623\u062D\u062F \u0623\u0639\u0636\u0627\u0621 \u0641\u0631\u064A\u0642\u0646\u0627 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u064A\u0643."}` : `Our AI assistant will welcome you ${opts.instant ? "within a minute" : "when the call starts"} and take the details of your matter, and ${alone ? "our team will follow up with you on WhatsApp." : "a member of our team may join you."}`;
      const nowText = !opts.instant ? "" : agentNote ? lang === "AR" ? `\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u0649 \u0627\u062C\u062A\u0645\u0627\u0639 Zoom \u0627\u0644\u0622\u0646:
${joinUrl}

${aiText}` : `You can join the Zoom call now:
${joinUrl}

${aiText}` : lang === "AR" ? `\u064A\u0645\u0643\u0646\u0643 \u0627\u0644\u0627\u0646\u0636\u0645\u0627\u0645 \u0625\u0644\u0649 \u0627\u062C\u062A\u0645\u0627\u0639 Zoom \u0645\u0639 \u0641\u0631\u064A\u0642\u0646\u0627 \u0627\u0644\u0622\u0646:
${joinUrl}

\u0623\u0628\u0644\u063A\u0646\u0627 \u0641\u0631\u064A\u0642\u0646\u0627 \u0648\u0633\u064A\u0646\u0636\u0645 \u0625\u0644\u064A\u0643 \u0623\u062D\u062F \u0623\u0639\u0636\u0627\u0626\u0647 \u0641\u064A \u0623\u0642\u0631\u0628 \u0648\u0642\u062A.` : `You can join the Zoom call with our team now:
${joinUrl}

We have let our team know, and a member of the team will join you as soon as possible.`;
      if (!opts.quiet) {
        await this.reply(
          conv,
          nowText || confirmText(slot, joinUrl, lang, agentNote ? aiText : ""),
          "scheduling",
          data,
          [opts.manual ? "Meeting created from the dashboard" : "Meeting booked automatically", agentNote].filter(Boolean).join(" \xB7 ")
        );
      }
      await this.db.log({ level: "success", text: `Meeting booked: ${who} with ${conv.staffName}, ${slot.label}.`, convId: conv.id });
      this.sheets.logBooking(cfg, conv, slot.label, minutes, joinUrl);
      await this.tellStaff(
        conv,
        data,
        `${opts.instant && !opts.manual ? "URGENT: the client asked to talk NOW. Zoom call starting" : "New meeting booked for"} ${slot.label} (UAE). Zoom: ${joinUrl}${conv.recallBotId ? "\nThe AI receptionist joins first and takes the details; join when you are ready." : ""}${briefText && conv.staffPhone ? `

${briefText.slice(0, 1200)}` : ""}`
      );
    } catch (e) {
      if (opts.manual) throw e;
      conv.status = "needs_staff";
      await this.reply(
        conv,
        lang === "AR" ? "\u062A\u0639\u0630\u0651\u0631 \u0625\u062A\u0645\u0627\u0645 \u0627\u0644\u062D\u062C\u0632 \u062A\u0644\u0642\u0627\u0626\u064A\u0627\u064B. \u0633\u064A\u062A\u0648\u0627\u0635\u0644 \u0645\u0639\u0643 \u0641\u0631\u064A\u0642\u0646\u0627 \u0642\u0631\u064A\u0628\u0627\u064B \u0644\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u0645\u0648\u0639\u062F." : "I could not complete the booking automatically. Our team will contact you shortly to confirm the time.",
        "scheduling",
        data
      );
      await this.db.log({ level: "error", text: `Booking failed: ${e.message}`, convId: conv.id });
      await this.tellStaff(conv, data, `Booking for ${slot.label} failed (${e.message}). Please book manually.`);
    }
  }
  async sendReceptionist(conv, data, startMs, label, opts = {}) {
    conv.recallBotId = await scheduleReceptionist(this.getCfg(), {
      meetingUrl: conv.zoomJoinUrl ?? "",
      startMs,
      botName: `${data.settings.assistantName} (AI)`,
      instructions: receptionistInstructions(data, conv, label, { afterHours: opts.afterHours, lawyerAway: opts.lawyerAway }),
      convId: conv.id
    });
    conv.recallGreeted = void 0;
    conv.meetingRecord = { status: "pending" };
  }
  /** Meetings page: sends the AI receptionist into a meeting that was booked without it. */
  async addReceptionist(convId, existingBotId) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      if (!recallReady(cfg)) throw new Error("Connect Recall.ai on the Connections page first.");
      const conv = await this.db.getConversation(convId);
      if (!conv?.zoomJoinUrl || !conv.meetingEndsAt) throw new Error("Meeting not found.");
      if (Date.parse(conv.meetingEndsAt) < Date.now()) throw new Error("This meeting has ended.");
      if (conv.recallBotId) {
        const state = await botState(cfg, conv.recallBotId).catch(() => null);
        if (state && !["call_ended", "recording_done", "done", "analysis_done", "media_expired", "fatal"].includes(state.code)) return conv;
      }
      if (existingBotId) {
        if (await botConversation(cfg, existingBotId) !== conv.id) throw new Error("That AI receptionist belongs to another meeting.");
        conv.recallBotId = existingBotId;
        conv.recallGreeted = existingBotId;
        conv.meetingRecord = { status: "pending" };
      } else {
        const startMs = conv.meetingStartsAt ? Date.parse(conv.meetingStartsAt) : Date.now();
        await this.sendReceptionist(conv, await this.training(), startMs, slotLabel(startMs, conv.lang));
      }
      conv.meetingSummary = void 0;
      this.push(conv, { from: "system", text: "The AI receptionist was sent to this Zoom meeting." });
      await this.db.putConversation(conv);
      return conv;
    });
  }
  greeting = /* @__PURE__ */ new Set();
  /** Someone joined a Zoom call with the AI receptionist: the AI speaks first. */
  async receptionistJoin(join4) {
    const cfg = this.getCfg();
    const data = await this.training();
    if (join4.name === `${data.settings.assistantName} (AI)`.slice(0, 100)) return;
    if (this.greeting.has(join4.botId)) return;
    this.greeting.add(join4.botId);
    const test = join4.convId === "receptionist-test";
    if (!test) {
      const claimed = await this.withLock(join4.convId, async () => {
        const conv = await this.db.getConversation(join4.convId);
        if (!conv || conv.recallBotId !== join4.botId || conv.recallGreeted === join4.botId) return false;
        conv.recallGreeted = join4.botId;
        await this.db.putConversation(conv);
        return true;
      });
      if (!claimed) return;
      await this.db.flush();
    }
    try {
      await greetClient(cfg, join4.botId);
    } catch (e) {
      await this.db.log({
        level: "warning",
        text: `The AI receptionist could not greet the client first: ${e.message}`,
        convId: test ? void 0 : join4.convId
      });
    }
  }
  recording = false;
  /** Saves the transcript and AI notes of finished Zoom meetings. */
  async collectMeetingRecords() {
    const cfg = this.getCfg();
    if (!recallReady(cfg) || this.recording) return;
    this.recording = true;
    try {
      const now = Date.now();
      const due = (await this.db.listConversations()).filter(
        (c) => c.meetingRecord?.status === "pending" && c.recallBotId && c.meetingStartsAt && now > Date.parse(c.meetingStartsAt) && now - Date.parse(c.meetingRecord.checkedAt ?? "1970-01-01") > RECORD_RETRY_MS
      );
      for (const c of due.slice(0, 3)) {
        const botId = c.recallBotId;
        const expired = now - Date.parse(c.meetingEndsAt ?? c.meetingStartsAt) > SUMMARY_GIVE_UP_MS;
        let lines = null;
        let notes = "";
        let transcript = "";
        try {
          lines = await botTranscript(cfg, botId);
          if (lines?.length) {
            transcript = transcriptText(lines);
            notes = await this.meetingNotes(c, transcript);
          }
        } catch (e) {
          if (now - this.lastRecordError > 36e5) {
            this.lastRecordError = now;
            await this.db.log({ level: "warning", text: `Meeting notes not available yet: ${e.message}`, convId: c.id });
          }
          lines = null;
        }
        await this.withLock(c.id, async () => {
          const conv = await this.db.getConversation(c.id);
          if (!conv || conv.recallBotId !== botId || conv.meetingRecord?.status !== "pending") return;
          const who = conv.clientName || `+${conv.clientPhone}`;
          if (lines?.length) {
            conv.meetingRecord = { status: "done", notes, transcript: transcript.slice(0, 6e4) };
            this.push(conv, { from: "system", text: `Notes from the Zoom meeting with ${who}:

${notes}`, note: "AI meeting notes" });
            await this.db.log({ level: "success", text: `Meeting notes saved for ${who}.`, convId: c.id });
            await this.tellStaff(conv, await this.training(), `Meeting notes for ${who}:
${notes.slice(0, 1500)}`);
          } else if (lines || expired) {
            conv.meetingRecord = { status: "none" };
          } else {
            conv.meetingRecord = { status: "pending", checkedAt: (/* @__PURE__ */ new Date()).toISOString() };
          }
          await this.db.putConversation(conv);
        });
      }
    } finally {
      this.recording = false;
    }
  }
  lastRecordError = 0;
  async meetingNotes(conv, transcript) {
    const cfg = this.getCfg();
    const s = (await this.training()).settings;
    const provider = s.aiProvider === "gemini" && providerReady(cfg, "gemini") ? "gemini" : providerReady(cfg, "openai") ? "openai" : "gemini";
    const model = provider === "gemini" ? s.geminiModel || "gemini-2.5-flash" : s.aiModel || "gpt-4o-mini";
    const res = await callProvider(cfg, provider, model, [
      {
        role: "system",
        content: [
          `You write internal meeting notes for the staff of ${s.firmName}, a law firm in the UAE.`,
          `The client is ${conv.clientName || "the client"}. "${s.assistantName} (AI)" is the firm's AI receptionist.`,
          "Use only what was said in the transcript. Never invent facts, amounts or dates.",
          'Write in English as plain text, without Markdown symbols such as ** or #. Use these headings on their own lines, with "- " bullets under each:',
          "Summary:",
          "What the client said:",
          "Key details: (names of parties, dates, amounts, places, documents mentioned)",
          "What the client asked:",
          "Next steps for our team:",
          "Leave out a heading when nothing was said about it. If the client barely spoke, say so briefly."
        ].join("\n")
      },
      { role: "user", content: transcript.slice(0, 6e4) }
    ]);
    const notes = res.reply.trim();
    if (!notes) throw new Error("The AI returned empty notes.");
    return notes;
  }
  botCache = /* @__PURE__ */ new Map();
  /** Booked Zoom calls from the last 7 days and ahead, with the AI receptionist's live status for current ones. */
  async meetings() {
    const cfg = this.getCfg();
    const now = Date.now();
    const list = [];
    for (const c of await this.db.listConversations()) {
      if (c.test || !c.zoomMeetingId) continue;
      const end = c.meetingEndsAt ? Date.parse(c.meetingEndsAt) : NaN;
      if (!Number.isFinite(end) || end < now - 7 * 864e5) continue;
      const start = c.meetingStartsAt ? Date.parse(c.meetingStartsAt) : end - 30 * 6e4;
      const joinUrl = c.zoomJoinUrl ?? [...c.messages].reverse().map((m) => /https:\/\/\S*zoom\.us\/j\/\S+/.exec(m.text)?.[0]).find(Boolean) ?? `https://zoom.us/j/${c.zoomMeetingId}`;
      let ai;
      if (c.recallBotId && recallReady(cfg)) {
        if (now < start - 15 * 6e4) ai = { code: "scheduled", label: "Scheduled to join" };
        else if (now > end + 60 * 6e4) ai = { code: "done", label: "Left the call" };
        else {
          const hit = this.botCache.get(c.recallBotId);
          if (hit && now - hit.at < 1e4) ai = hit.state;
          else {
            try {
              ai = await botState(cfg, c.recallBotId);
              this.botCache.set(c.recallBotId, { at: now, state: ai });
            } catch {
              ai = { code: "unknown", label: "Status unavailable" };
            }
          }
        }
      }
      const aiLeft = ai && ["call_ended", "recording_done", "done", "analysis_done", "media_expired", "fatal"].includes(ai.code);
      const phase = now < start - 5 * 6e4 ? "upcoming" : now > end + 15 * 6e4 || aiLeft && now > start + 5 * 6e4 ? "ended" : "live";
      list.push({
        convId: c.id,
        clientName: c.clientName || `+${c.clientPhone}`,
        clientPhone: c.clientPhone,
        staffName: c.staffName,
        start: new Date(start).toISOString(),
        end: new Date(end).toISOString(),
        joinUrl,
        zoomMeetingId: c.zoomMeetingId,
        phase,
        ai,
        summary: c.meetingSummary,
        record: c.meetingRecord,
        ...c.meetingBrief ?? {}
      });
    }
    return list.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }
  /** After a booked Zoom call ends, copies Zoom's AI Companion summary into the chat and sends it to staff. */
  async collectMeetingSummaries() {
    const cfg = this.getCfg();
    if (!zoomReady(cfg)) return;
    const now = Date.now();
    const due = (await this.db.listConversations()).filter(
      (c) => c.meetingSummary === "pending" && c.zoomMeetingId && c.meetingEndsAt && now > Date.parse(c.meetingEndsAt) + SUMMARY_WAIT_MS && now - Date.parse(c.summaryCheckedAt ?? "1970-01-01") > SUMMARY_RETRY_MS
    );
    for (const { id } of due) {
      await this.withLock(id, async () => {
        const conv = await this.db.getConversation(id);
        if (!conv || conv.meetingSummary !== "pending" || !conv.zoomMeetingId || !conv.meetingEndsAt) return;
        const who = conv.clientName || `+${conv.clientPhone}`;
        const expired = Date.now() - Date.parse(conv.meetingEndsAt) > SUMMARY_GIVE_UP_MS;
        conv.summaryCheckedAt = (/* @__PURE__ */ new Date()).toISOString();
        let found = null;
        try {
          found = await meetingSummary(cfg, conv.zoomMeetingId, conv.zoomMeetingUuid);
        } catch (e) {
          if (Date.now() - this.lastSummaryError > 36e5) {
            this.lastSummaryError = Date.now();
            await this.db.log({ level: "warning", text: `Zoom meeting summary not available: ${e.message}`, convId: id });
          }
        }
        if (found) {
          conv.meetingSummary = "done";
          const link = found.docUrl ? `

Full summary in Zoom: ${found.docUrl}` : "";
          this.push(conv, { from: "system", text: `Zoom AI summary of the meeting with ${who}:

${found.text}${link}`, note: "Zoom AI Companion" });
          await this.db.log({ level: "success", text: `Meeting summary saved for ${who}.`, convId: id });
          await this.tellStaff(conv, await this.training(), `Meeting summary for ${who}:
${found.text.slice(0, 700)}${link}`);
        } else if (expired) {
          conv.meetingSummary = "none";
          this.push(conv, {
            from: "system",
            text: "No Zoom AI summary was found for this meeting. It may not have taken place, or Meeting Summary is switched off in Zoom."
          });
        }
        await this.db.putConversation(conv);
      });
    }
  }
  /* Staff actions from the dashboard inbox */
  /** Sends a photo, video or PDF from the dashboard chat. The caption is optional. */
  async staffSendFile(convId, bytes, mime, name, caption) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error("Conversation not found.");
      if (conv.source === "relevance") throw new Error("This chat is answered in Relevance. Send the file from WhatsApp.");
      const media = await saveChatFile(cfg.dataDir, bytes, mime, name, cfg);
      const noteText = caption.trim().slice(0, 1e3);
      let delivered = true;
      let note = "";
      if (!conv.test) {
        if (!lineReady(cfg, conv.lineId)) {
          delivered = false;
          note = "Not sent: WhatsApp is not connected on the server.";
        } else {
          try {
            await sendFile(cfg, conv.lineId, conv.clientPhone, {
              bytes,
              name: media.name,
              mime: media.mime,
              caption: noteText || void 0
            });
          } catch (e) {
            delivered = false;
            note = `Not sent: ${e.message}`;
          }
        }
      }
      this.push(conv, {
        from: "staff",
        text: noteText || media.name,
        media,
        delivered,
        note: note || void 0
      });
      conv.mode = "staff";
      conv.status = "staff";
      conv.unread = 0;
      await this.db.putConversation(conv);
      return conv;
    });
  }
  async chatFile(id) {
    const cfg = this.getCfg();
    const local = await readChatFile(cfg.dataDir, id, cfg);
    if (local) return local;
    const conversations = await this.db.listConversations();
    for (const conv of conversations) {
      const media = conv.messages.find((m) => m.media?.id === id)?.media;
      if (media) return readChatFile(cfg.dataDir, id, cfg, media);
    }
    return null;
  }
  async staffReply(convId, text, learn) {
    return this.withLock(convId, async () => {
      const cfg = this.getCfg();
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error("Conversation not found.");
      const body = text.trim();
      if (!body) throw new Error("Write a reply first.");
      let delivered = true;
      let note = "";
      if (!conv.test) {
        if (!lineReady(cfg, conv.lineId)) {
          delivered = false;
          note = "Not sent: WhatsApp is not connected on the server.";
        } else {
          try {
            await sendText2(cfg, conv.lineId, conv.clientPhone, body);
          } catch (e) {
            delivered = false;
            note = `Not sent: ${e.message}`;
          }
        }
      }
      this.push(conv, { from: "staff", text: body, delivered, note: note || void 0 });
      conv.mode = "staff";
      conv.status = "staff";
      conv.unread = 0;
      let learned = { saved: false };
      const data = await this.training();
      const lastClient = [...conv.messages].reverse().find((m) => m.from === "client" && !m.text.startsWith("["));
      if (learn && data.settings.autoLearn && lastClient) {
        const why = reusableReason(body, conv.clientName);
        if (why) {
          learned = { saved: false, reason: `Not saved as a general answer because ${why}.` };
        } else {
          const qa = {
            id: `learned-${Date.now().toString(36)}`,
            question: lastClient.text,
            answer: body,
            lang: detectStyle(body).replyLang,
            category: "General",
            learned: true
          };
          await this.db.setTraining({ ...data, qas: [qa, ...data.qas] });
          learned = { saved: true };
          await this.db.log({ level: "success", text: `Learned a new answer from ${conv.staffName}: "${lastClient.text.slice(0, 80)}"`, convId });
        }
      }
      await this.db.putConversation(conv);
      this.sheets.logConversation(cfg, conv);
      return { conversation: conv, learned };
    });
  }
  async setMode(convId, mode) {
    return this.withLock(convId, async () => {
      const conv = await this.db.getConversation(convId);
      if (!conv) throw new Error("Conversation not found.");
      conv.mode = mode;
      conv.status = mode === "ai" ? "ai" : "staff";
      this.push(conv, {
        from: "system",
        text: mode === "ai" ? "Handed back to the AI assistant." : `${conv.staffName}'s team took over this chat.`
      });
      await this.db.putConversation(conv);
      this.sheets.logConversation(this.getCfg(), conv);
      return conv;
    });
  }
  async markSeen(convId) {
    return this.withLock(convId, async () => {
      const conv = await this.db.getConversation(convId);
      if (!conv?.unread) return;
      conv.unread = 0;
      await this.db.putConversation(conv);
    });
  }
};

// server/api.ts
var instances = /* @__PURE__ */ new Map();
function remoteFor(getCfg) {
  return {
    async read(name) {
      const cfg = getCfg();
      if (!imageKitReady(cfg)) return null;
      const raw = await downloadStateFile(cfg, `${name}.json`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.updatedAt !== "string" || parsed.data === void 0) return null;
      return { updatedAt: parsed.updatedAt, data: parsed.data };
    },
    async write(name, updatedAt, data) {
      const cfg = getCfg();
      if (!imageKitReady(cfg)) return;
      await uploadStateFile(cfg, `${name}.json`, JSON.stringify({ updatedAt, data }));
    }
  };
}
function autopilotFor(getCfg) {
  const dir = getCfg().dataDir;
  let ap = instances.get(dir);
  if (!ap) {
    const cloud = Boolean(process.env.VERCEL) && imageKitReady(getCfg());
    ap = new Autopilot(getCfg, new Storage(dir, remoteFor(getCfg), cloud));
    instances.set(dir, ap);
  }
  return ap;
}
var inboxes = /* @__PURE__ */ new Map();
function relevanceInboxFor(ap, dir) {
  let s = inboxes.get(dir);
  if (!s) {
    s = new RelevanceInbox(ap.db, (level, text) => void ap.db.log({ level, text }));
    inboxes.set(dir, s);
  }
  return s;
}
var syncs = /* @__PURE__ */ new Map();
function relevanceSyncFor(ap, dir) {
  let s = syncs.get(dir);
  if (!s) {
    s = new RelevanceSync((level, text) => void ap.db.log({ level, text }));
    syncs.set(dir, s);
  }
  return s;
}
function summary(c) {
  const { messages, seenIds: _s, pendingSlots: _p, meetingRecord: _m, ...rest } = c;
  const last = [...messages].reverse().find((m) => m.from !== "system") ?? messages[messages.length - 1];
  const lastText = last?.media ? `${last.media.kind === "pdf" ? "PDF" : last.media.kind === "video" ? "Video" : "Photo"}${last.text && last.text !== last.media.name ? `: ${last.text}` : ""}` : last?.text ?? "";
  const alert = [...messages].reverse().find((m) => m.from === "system" && /notified on WhatsApp|could not be notified|Could not notify/.test(m.text));
  const staffAlert = !alert ? void 0 : /notified on WhatsApp/.test(alert.text) ? "sent" : "missed";
  return { ...rest, lastText, lastFrom: last?.from ?? "client", lastDelivered: last?.delivered, staffAlert };
}
function validTraining(d) {
  const t = d;
  return !!t && typeof t === "object" && Array.isArray(t.qas) && Array.isArray(t.docs) && !!t.settings;
}
function validMessages(messages) {
  return Array.isArray(messages) && messages.length > 0 && messages.length <= 24 && messages.every(
    (m) => m && ["system", "user", "assistant"].includes(m.role) && typeof m.content === "string" && m.content.length <= 8e4
  );
}
function configFrom(env) {
  const base2 = readConfig(env);
  return readConfig({ ...env, ...savedConnections(base2.dataDir) });
}
var CLOUD_CONNECTIONS = "connections.enc.json";
function cloudConnections(getEnv) {
  let loadedAt = 0;
  let loading = null;
  const host = () => readConfig(getEnv());
  const enabled = () => Boolean(process.env.VERCEL) && imageKitReady(host());
  return {
    async load(force = false) {
      if (!enabled()) return;
      if (!force && Date.now() - loadedAt < 1e4) return;
      loading ??= (async () => {
        const base2 = host();
        const sealed = await downloadStateFile(base2, CLOUD_CONNECTIONS);
        let values = {};
        if (sealed) {
          try {
            values = openConnections(base2.imagekit.privateKey, sealed);
          } catch {
          }
        }
        restoreConnections(base2.dataDir, values);
        loadedAt = Date.now();
      })().finally(() => {
        loading = null;
      });
      await loading;
    },
    async save() {
      if (!enabled()) return;
      const base2 = host();
      await uploadStateFile(base2, CLOUD_CONNECTIONS, sealConnections(base2.imagekit.privateKey, savedConnections(base2.dataDir)));
      loadedAt = Date.now();
    }
  };
}
function liveOrigin(cfg, req) {
  if (!process.env.VERCEL || process.env.VERCEL_ENV !== "production") return "";
  if (cfg.publicUrl) return cfg.publicUrl;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "").split(",")[0].trim();
  if (/^[a-z0-9.-]+$/i.test(host) && !host.endsWith(".vercel.app")) return `https://${host}`;
  const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return domain ? `https://${domain}` : "";
}
function createApiHandler(getEnv) {
  const getConfig = () => configFrom(getEnv());
  const sharedKeys = cloudConnections(getEnv);
  let webhookQueue = Promise.resolve();
  const loginLimit = rateLimiter(10);
  const apiLimit = rateLimiter(300);
  const chatLimit = rateLimiter(60);
  const simLimit = rateLimiter(30);
  const pollRelevance = async () => {
    const cfg = getConfig();
    if (!relevanceReady(cfg)) return;
    const ap = autopilotFor(getConfig);
    await relevanceInboxFor(ap, cfg.dataDir).sync(cfg, await ap.training());
  };
  if (!process.env.VERCEL) {
    const timers = globalThis;
    clearInterval(timers.__almahyRelevancePoll);
    timers.__almahyRelevancePoll = setInterval(() => void pollRelevance().catch(() => void 0), 15e3);
    timers.__almahyRelevancePoll.unref();
    const summaries = globalThis;
    clearInterval(summaries.__almahyZoomSummaries);
    summaries.__almahyZoomSummaries = setInterval(
      () => void autopilotFor(getConfig).collectMeetingSummaries().catch(() => void 0),
      5 * 6e4
    );
    summaries.__almahyZoomSummaries.unref();
    const records = globalThis;
    clearInterval(records.__almahyMeetingRecords);
    records.__almahyMeetingRecords = setInterval(
      () => void autopilotFor(getConfig).collectMeetingRecords().catch(() => void 0),
      6e4
    );
    records.__almahyMeetingRecords.unref();
    const approvals = globalThis;
    clearInterval(approvals.__almahyApprovals);
    approvals.__almahyApprovals = setInterval(() => void autopilotFor(getConfig).expireApprovals().catch(() => void 0), 2e4);
    approvals.__almahyApprovals.unref();
    startGreenListener(
      getConfig,
      (msg) => autopilotFor(getConfig).handleIncoming(msg),
      (level, text) => void autopilotFor(getConfig).db.log({ level, text })
    );
    void autopilotFor(getConfig).db.publishAll();
  }
  const handle = async (req, res, next) => {
    const url = new URL(req.url ?? "/", "http://local");
    const path = url.pathname;
    if (!path.startsWith("/api/") && !path.startsWith("/webhook/")) return next();
    try {
      await sharedKeys.load();
    } catch {
      return sendJson(res, 503, { error: "Connection settings could not be loaded. Please try again." });
    }
    const cfg = getConfig();
    const ap = autopilotFor(getConfig);
    const method = req.method ?? "GET";
    const ip = clientIp(req);
    if (path === GREEN_WEBHOOK_PATH) {
      if (method !== "POST") return sendText(res, 405, "Method not allowed.");
      if (!greenReady(cfg)) return sendText(res, 503, "Not configured.");
      const auth = String(req.headers.authorization ?? "").replace(/^Bearer\s+/i, "").trim();
      if (!safeEqual(auth, greenWebhookToken(cfg))) return sendText(res, 401, "Unauthorized.");
      let payload;
      try {
        payload = await readJson(req, 2e6);
      } catch {
        return sendText(res, 200, "Ignored.");
      }
      const msg = fromGreenWebhook(cfg, payload);
      if (!msg) return sendText(res, 200, "OK");
      const job = webhookQueue.then(async () => {
        await ap.db.refresh();
        try {
          await ap.db.deferred(async () => {
            await ap.expireApprovals().catch(() => void 0);
            await ap.handleIncoming(msg);
            await ap.collectMeetingRecords().catch(() => void 0);
          });
        } finally {
          await ap.db.flush();
        }
      });
      webhookQueue = job.catch(() => void 0);
      try {
        await job;
      } catch (e) {
        await ap.db.log({ level: "error", text: `Could not process a WhatsApp message: ${e.message}` }).catch(() => void 0);
        return sendText(res, 503, "Try again.");
      }
      return sendText(res, 200, "OK");
    }
    if (path === RECALL_WEBHOOK_PATH || path === RECALL_WEBHOOK_PATH.slice(0, -1)) {
      if (method !== "POST") return sendText(res, 405, "Method not allowed.");
      if (!recallReady(cfg) || !safeEqual(url.searchParams.get("token") ?? "", recallWebhookToken(cfg))) {
        return sendText(res, 401, "Unauthorized.");
      }
      const join4 = fromRecallWebhook(await readJson(req, 2e5).catch(() => null));
      if (join4) {
        await ap.db.refresh().catch(() => void 0);
        await ap.receptionistJoin(join4).catch(() => void 0);
        await ap.db.flush().catch(() => void 0);
      }
      return sendText(res, 200, "OK");
    }
    if (path === "/webhook/whatsapp") {
      if (method === "GET") {
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token") ?? "";
        const challenge = url.searchParams.get("hub.challenge") ?? "";
        if (mode === "subscribe" && cfg.whatsapp.verifyToken && safeEqual(token, cfg.whatsapp.verifyToken)) {
          await ap.db.log({ level: "success", text: "WhatsApp webhook verified by Meta." });
          return sendText(res, 200, challenge);
        }
        return sendText(res, 403, "Verification failed.");
      }
      if (method === "POST") {
        let raw;
        try {
          raw = await readRawBody(req, 2e6);
        } catch {
          return sendText(res, 413, "Too large.");
        }
        if (!cfg.whatsapp.appSecret) {
          await ap.db.log({ level: "error", text: "WhatsApp message rejected: WHATSAPP_APP_SECRET is not set on the server." });
          return sendText(res, 503, "Not configured.");
        }
        const sig = req.headers["x-hub-signature-256"];
        if (!verifySignature(cfg, raw, Array.isArray(sig) ? sig[0] : sig)) {
          return sendText(res, 401, "Invalid signature.");
        }
        sendText(res, 200, "EVENT_RECEIVED");
        let body;
        try {
          body = JSON.parse(raw.toString("utf8"));
        } catch {
          return;
        }
        for (const msg of parseWebhook(body)) {
          ap.handleIncoming(msg).catch(
            (e) => ap.db.log({ level: "error", text: `Could not process a WhatsApp message: ${e.message}` })
          );
        }
        return;
      }
      return sendText(res, 405, "Method not allowed.");
    }
    if (path === "/api/auth/check" && method === "POST") {
      if (!loginLimit(ip)) return sendJson(res, 429, { error: "Too many attempts. Wait a minute and try again." });
      let body = {};
      try {
        body = await readJson(req, 1e4);
      } catch {
        return sendJson(res, 400, { error: "Invalid request." });
      }
      const ok = typeof body.password === "string" && safeEqual(body.password, cfg.password);
      if (!ok) return sendJson(res, 401, { error: "Incorrect password." });
      return sendJson(res, 200, { ok: true, defaultPassword: !cfg.passwordFromEnv });
    }
    if (!apiLimit(ip)) return sendJson(res, 429, { error: "Too many requests. Wait a moment." });
    const pass = req.headers["x-dashboard-pass"];
    if (typeof pass !== "string" || !safeEqual(pass, cfg.password)) {
      return sendJson(res, 401, { error: "Not signed in." });
    }
    try {
      if (path === "/api/ai/status" && method === "GET") {
        return sendJson(res, 200, {
          configured: Boolean(cfg.openaiKey || cfg.geminiKey || cfg.relevanceKey),
          openai: Boolean(cfg.openaiKey),
          gemini: Boolean(cfg.geminiKey),
          relevance: Boolean(cfg.relevanceKey),
          relevanceRegion: cfg.relevanceRegion,
          relevanceProject: cfg.relevanceProject
        });
      }
      if (path === "/api/ai/chat" && method === "POST") {
        if (!chatLimit(ip)) return sendJson(res, 429, { error: "Too many requests. Wait a moment and try again." });
        const p = await readJson(req, 25e4);
        const provider = p.provider === "gemini" || p.provider === "relevance" || p.provider === "openai" ? p.provider : cfg.geminiKey ? "gemini" : cfg.openaiKey ? "openai" : "relevance";
        const model = typeof p.model === "string" ? p.model.trim() : "";
        const agentId = typeof p.agentId === "string" ? p.agentId.trim() : "";
        if (model && !/^[A-Za-z0-9._:-]{1,64}$/.test(model) || !validMessages(p.messages)) {
          return sendJson(res, 400, { error: "The request was not valid." });
        }
        if (!providerReady(cfg, provider)) {
          return sendJson(res, 503, { error: `${provider === "gemini" ? "Gemini" : provider === "relevance" ? "Relevance AI" : "OpenAI"} is not connected on the server.` });
        }
        const r = await callProvider(cfg, provider, model, p.messages, agentId);
        return sendJson(res, 200, r);
      }
      if (path === "/api/ai/relevance/agents" && method === "POST") {
        const body = await readJson(req, 5e4);
        const key = (body.apiKey || cfg.relevanceKey).trim();
        const region = (body.region || cfg.relevanceRegion).trim();
        const projectId = (body.projectId || cfg.relevanceProject).trim();
        if (!key) return sendJson(res, 503, { error: "No Relevance AI API key found. Add RELEVANCE_API_KEY on the server or paste it here." });
        const r = await fetch(`${relevanceBaseUrl(region)}/agents/list`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: buildRelevanceAuth(key, projectId) },
          body: JSON.stringify({ page_size: 50 }),
          signal: AbortSignal.timeout(25e3)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          return sendJson(res, 502, { error: j.error || j.message || `Relevance AI returned ${r.status}. Check the key, region and project ID.` });
        }
        const agents = (j.results ?? []).map((a) => ({
          id: a.agent_id ?? "",
          name: a.name || "Unnamed Agent",
          description: a.description || "",
          model: a.model || ""
        }));
        return sendJson(res, 200, { agents, region, projectId });
      }
      if (path === "/api/ai/relevance/sync" && method === "POST") {
        const body = await readJson(req, 25e4);
        const key = (body.apiKey || cfg.relevanceKey).trim();
        const region = (body.region || cfg.relevanceRegion).trim();
        const projectId = (body.projectId || cfg.relevanceProject).trim();
        if (!key) return sendJson(res, 503, { error: "No Relevance AI API key found. Add RELEVANCE_API_KEY on the server or paste it here." });
        const payload = {
          name: body.name || "Almahy Legal Client Assistant",
          system_prompt: body.systemPrompt || "",
          description: "Trained from the Almahy AI Management Dashboard (Arabic & English client assistant)."
        };
        if (body.agentId) payload.agent_id = body.agentId;
        const r = await fetch(`${relevanceBaseUrl(region)}/agents/upsert`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: buildRelevanceAuth(key, projectId) },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(3e4)
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) {
          return sendJson(res, 502, { error: j.error || j.message || `Relevance AI upsert failed (${r.status}).` });
        }
        const agentId = j.agent_id || body.agentId || "";
        return sendJson(res, 200, {
          ok: true,
          agentId,
          agentUrl: `https://app.relevanceai.com/notebook/${region}/${projectId}/${agentId}`,
          workforceUrl: `https://app.relevanceai.com/workspace/${region}/${projectId}?tab=workforces`
        });
      }
      if (path === "/api/connections") {
        if (method === "GET") {
          return sendJson(res, 200, { fields: describeConnections(getEnv(), cfg.dataDir) });
        }
        if (method === "PUT") {
          const b = await readJson(req, 1e5);
          if (!b.values || typeof b.values !== "object") return sendJson(res, 400, { error: "Nothing to save." });
          await sharedKeys.load(true);
          updateConnections(cfg.dataDir, b.values);
          await sharedKeys.save();
          await ap.db.log({ level: "info", text: `Connection settings updated: ${Object.keys(b.values).join(", ")}.` });
          const next2 = getConfig();
          const origin = liveOrigin(next2, req);
          if (origin && greenReady(next2) && Object.keys(b.values).some((k) => k.startsWith("GREENAPI_"))) {
            try {
              await setGreenWebhook(next2, origin, true);
              await ap.db.log({ level: "info", text: "Green API connected: new WhatsApp messages are answered by the live website." });
            } catch (e) {
              await ap.db.log({ level: "warning", text: `Green API webhook was not set: ${e.message}` });
            }
          }
          return sendJson(res, 200, { fields: describeConnections(getEnv(), cfg.dataDir) });
        }
      }
      if (path === "/api/connections/google/test" && method === "POST") {
        const results = [];
        if (!googleReady(cfg)) {
          return sendJson(res, 200, {
            results: [{ name: "Google", ok: false, detail: "Paste the service account JSON key first." }]
          });
        }
        try {
          await accessToken(cfg);
          results.push({ name: "Google sign-in", ok: true, detail: `Signed in as ${cfg.google.clientEmail}.` });
        } catch (e) {
          results.push({ name: "Google sign-in", ok: false, detail: e.message });
          return sendJson(res, 200, { results });
        }
        if (cfg.google.sheetId) {
          try {
            const s = await setupSheet(cfg);
            results.push({
              name: "Google Sheet",
              ok: true,
              detail: `"${s.title}" is ready.${s.created.length ? ` Added tabs: ${s.created.join(", ")}.` : " All tabs were already there."}`
            });
          } catch (e) {
            results.push({ name: "Google Sheet", ok: false, detail: e.message });
          }
        }
        const cals = Array.from(
          new Set([cfg.google.calendarId, ...(await ap.training()).whatsappRoutes.map((r) => r.calendarId ?? "")].filter(Boolean))
        );
        for (const cal of cals) {
          try {
            const now = /* @__PURE__ */ new Date();
            await busyTimes(cfg, cal, now, new Date(now.getTime() + 36e5));
            results.push({ name: `Calendar ${cal}`, ok: true, detail: "Free and busy times can be read." });
          } catch (e) {
            results.push({ name: `Calendar ${cal}`, ok: false, detail: e.message });
          }
        }
        return sendJson(res, 200, { results });
      }
      if (path === "/api/connections/google/training" && method === "POST") {
        if (!sheetReady(cfg)) return sendJson(res, 400, { error: "Connect Google and add the sheet link first." });
        return sendJson(res, 200, { qas: await readTrainingRows(cfg) });
      }
      if (path === "/api/connections/google/samples" && method === "POST") {
        if (!sheetReady(cfg)) return sendJson(res, 400, { error: "Connect Google and add the sheet link first." });
        const r = await addSampleRows(cfg);
        if (r.added.length) await ap.db.log({ level: "info", text: `Sample rows added to the Google Sheet: ${r.added.join(", ")}.` });
        return sendJson(res, 200, r);
      }
      if (path === "/api/connections/relevance/test" && method === "POST") {
        const sync = relevanceSyncFor(ap, cfg.dataDir);
        const agentId = (await ap.training()).settings.relevanceAgentId;
        if (!relevanceReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: "Paste the Relevance AI API key first.", agents: [], agentId, lastSync: null });
        }
        try {
          const agents = await listAgents(cfg);
          return sendJson(res, 200, {
            ok: true,
            detail: `Connected. ${agents.length} agent${agents.length === 1 ? "" : "s"} in this project.`,
            agents,
            agentId,
            agentUrl: agentId ? agentUrl(cfg, agentId) : "",
            lastSync: sync.lastSync
          });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: e.message, agents: [], agentId, lastSync: sync.lastSync });
        }
      }
      if (path === "/api/connections/relevance/push" && method === "POST") {
        if (!relevanceReady(cfg)) return sendJson(res, 400, { error: "Paste the Relevance AI API key first." });
        const b = await readJson(req, 1e4);
        const data = await ap.training();
        const target = typeof b.agentId === "string" ? b.agentId.trim() : data.settings.relevanceAgentId;
        const id = await pushAgent(cfg, data, target);
        if (id && id !== data.settings.relevanceAgentId) {
          await ap.db.setTraining({ ...data, settings: { ...data.settings, relevanceAgentId: id } });
        }
        const sync = relevanceSyncFor(ap, cfg.dataDir);
        sync.lastSync = { at: (/* @__PURE__ */ new Date()).toISOString(), ok: true, detail: "Relevance agent has the latest training." };
        await ap.db.log({ level: "info", text: `${target ? "Updated" : "Created"} the Relevance AI WhatsApp agent with the latest training.` });
        return sendJson(res, 200, { agentId: id, agentUrl: agentUrl(cfg, id), created: !target, lastSync: sync.lastSync });
      }
      if (path === "/api/connections/zoom/test" && method === "POST") {
        if (!zoomReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: "Enter the Account ID, Client ID and Client Secret first." });
        }
        try {
          return sendJson(res, 200, { ok: true, detail: await checkZoom(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: e.message });
        }
      }
      if (path === "/api/connections/recall/test" && method === "POST") {
        if (!recallReady(cfg)) return sendJson(res, 200, { ok: false, detail: "Enter the Recall.ai API key first." });
        try {
          return sendJson(res, 200, { ok: true, detail: await checkRecall(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: e.message });
        }
      }
      if (path === "/api/connections/recall/try" && method === "POST") {
        if (!zoomReady(cfg)) return sendJson(res, 400, { error: "Connect Zoom first." });
        if (!recallReady(cfg)) return sendJson(res, 400, { error: "Save the Recall.ai API key first." });
        const data = withDefaults((await ap.db.getTraining()).data);
        const now = Date.now();
        const m = await createMeeting(cfg, "Almahy AI receptionist: test call (safe to delete)", uaeLocalIso(now), 30, true);
        const route = data.whatsappRoutes.find((r) => r.enabled);
        const at = new Date(now).toISOString();
        const fake = {
          id: "receptionist-test",
          clientPhone: "",
          clientName: "Test client",
          lineId: "test",
          lineLabel: route?.label ?? "WhatsApp",
          staffName: route?.staffName ?? "the lawyer",
          staffRole: route?.staffRole ?? "",
          mode: "ai",
          status: "booked",
          lang: "EN",
          unread: 0,
          lastAt: at,
          createdAt: at,
          messages: [{ id: "t1", from: "client", text: "Hello, I would like a consultation about a rental dispute.", at }],
          seenIds: [],
          test: true
        };
        const botId = await scheduleReceptionist(cfg, {
          meetingUrl: m.joinUrl,
          startMs: now,
          botName: `${data.settings.assistantName} (AI)`,
          instructions: receptionistInstructions(data, fake, "now"),
          convId: fake.id
        });
        await ap.db.log({ level: "info", text: "AI receptionist test call started from the Connections page." });
        return sendJson(res, 200, { joinUrl: m.joinUrl, botId });
      }
      if (path === "/api/connections/imagekit/test" && method === "POST") {
        if (!imageKitReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: "Enter the ImageKit private key and URL endpoint first." });
        }
        try {
          return sendJson(res, 200, { ok: true, detail: await checkImageKit(cfg) });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: e.message });
        }
      }
      if (path === "/api/connections/greenapi/test" && method === "POST") {
        if (!greenReady(cfg)) {
          return sendJson(res, 200, { ok: false, detail: "Enter the Instance ID and API token first." });
        }
        try {
          const { state, phone } = await greenState(cfg);
          if (state === "authorized") {
            const origin = liveOrigin(cfg, req);
            if (origin) {
              await setGreenWebhook(cfg, origin).catch(
                (e) => ap.db.log({ level: "warning", text: `Green API webhook was not set: ${e.message}` })
              );
            }
            return sendJson(res, 200, {
              ok: true,
              detail: `Connected${phone ? `: WhatsApp +${phone} is linked` : ""}. New messages are answered within seconds.`
            });
          }
          return sendJson(res, 200, {
            ok: false,
            detail: state === "notAuthorized" ? "The keys work, but WhatsApp is not linked yet: open the instance in console.green-api.com and scan its QR code with WhatsApp on the firm's phone (Settings \u2192 Linked devices \u2192 Link a device)." : `Green API instance state: ${state}. Open console.green-api.com to check it.`
          });
        } catch (e) {
          return sendJson(res, 200, { ok: false, detail: e.message });
        }
      }
      if (path === "/api/connections/zoom/test-meeting" && method === "POST") {
        if (!zoomReady(cfg)) return sendJson(res, 400, { error: "Connect Zoom first." });
        const start = Date.now() + 24 * 36e5;
        const rounded = start - start % (30 * 6e4);
        const m = await createMeeting(cfg, "Almahy AI: connection test (safe to delete)", uaeLocalIso(rounded), 30);
        await ap.db.log({ level: "success", text: "Zoom test meeting created from the Connections page." });
        return sendJson(res, 200, { joinUrl: m.joinUrl, id: m.id });
      }
      if (path === "/api/autopilot/status" && method === "GET") {
        if (process.env.VERCEL) await ap.expireApprovals().catch(() => void 0);
        const t = await ap.db.getTraining();
        const data = withDefaults(t.data);
        const convs = (await ap.db.listConversations()).filter((c) => !c.test);
        const today = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
        const origin = cfg.publicUrl || `${req.headers["x-forwarded-proto"] || "http"}://${req.headers["x-forwarded-host"] || req.headers.host}`;
        const status = {
          serverTime: (/* @__PURE__ */ new Date()).toISOString(),
          enabled: data.settings.autopilotEnabled,
          trainingVersion: t.version,
          trainingUpdatedAt: t.updatedAt || void 0,
          ai: {
            openai: Boolean(cfg.openaiKey),
            gemini: Boolean(cfg.geminiKey),
            relevance: Boolean(cfg.relevanceKey),
            provider: data.settings.aiEnabled && providerReady(cfg, data.settings.aiProvider) ? data.settings.aiProvider : ""
          },
          relevanceAgent: relevanceReady(cfg) && Boolean(data.settings.relevanceAgentId),
          whatsapp: {
            token: Boolean(cfg.whatsapp.token),
            verifyToken: Boolean(cfg.whatsapp.verifyToken),
            appSecret: Boolean(cfg.whatsapp.appSecret),
            staffTemplate: Boolean(cfg.whatsapp.staffTemplate),
            greenApi: greenReady(cfg),
            lines: data.whatsappRoutes.filter((r) => r.enabled && r.phoneNumberId).map((r) => ({ label: r.label, phoneNumberId: r.phoneNumberId ?? "" }))
          },
          google: googleReady(cfg) && Boolean(cfg.google.calendarId || data.whatsappRoutes.some((r) => r.calendarId)),
          sheet: sheetReady(cfg),
          zoom: zoomReady(cfg),
          recall: recallReady(cfg),
          imagekit: imageKitReady(cfg),
          publicUrl: cfg.publicUrl,
          webhookUrl: `${origin}/webhook/whatsapp`,
          counts: {
            conversations: convs.length,
            needsStaff: convs.filter((c) => c.status === "needs_staff").length,
            aiHandled: convs.filter((c) => c.status === "ai").length,
            booked: convs.filter((c) => c.status === "booked").length,
            today: convs.filter((c) => c.lastAt.startsWith(today)).length
          }
        };
        return sendJson(res, 200, status);
      }
      if (path === "/api/autopilot/training") {
        if (method === "GET") return sendJson(res, 200, await ap.db.getTraining());
        if (method === "PUT") {
          const body = await readJson(req, 25e6);
          if (!validTraining(body.data)) return sendJson(res, 400, { error: "Training data is not valid." });
          const cur = await ap.db.getTraining();
          let data = body.data;
          if (typeof body.baseVersion === "number" && body.baseVersion < cur.version && cur.data) {
            const have = new Set(data.qas.map((q) => q.id));
            const learned = cur.data.qas.filter((q) => q.learned && !have.has(q.id));
            if (learned.length) data = { ...data, qas: [...learned, ...data.qas] };
          }
          const saved = await ap.db.setTraining({
            ...data,
            whatsappRoutes: syncStaffNumbers(data.whatsappRoutes ?? [])
          });
          await ap.refreshStaffPhones(saved.data ?? data);
          relevanceSyncFor(ap, cfg.dataDir).schedule(cfg, saved.data ?? data);
          return sendJson(res, 200, saved);
        }
      }
      if (path === "/api/autopilot/conversations" && method === "GET") {
        const list = (await ap.db.listConversations()).filter((c) => c.lineId !== MEETING_LINE);
        return sendJson(res, 200, { conversations: list.map(summary) });
      }
      const fileMatch = path.match(/^\/api\/autopilot\/files\/([^/]+)$/);
      if (fileMatch && method === "GET") {
        const saved = await ap.chatFile(decodeURIComponent(fileMatch[1]));
        if (!saved) return sendJson(res, 404, { error: "File not found." });
        res.statusCode = 200;
        res.setHeader("Content-Type", saved.media.mime || "application/octet-stream");
        res.setHeader("Content-Length", saved.bytes.length);
        res.setHeader("Content-Disposition", `inline; filename="${saved.media.name.replace(/"/g, "")}"`);
        res.setHeader("Cache-Control", "private, max-age=3600");
        res.end(saved.bytes);
        return;
      }
      const convMatch = path.match(/^\/api\/autopilot\/conversations\/([^/]+)(?:\/(reply|file|mode|seen|zoom|approval))?$/);
      if (convMatch) {
        const id = decodeURIComponent(convMatch[1]);
        const action = convMatch[2];
        if (!action && method === "GET") {
          const c = await ap.db.getConversation(id);
          return c ? sendJson(res, 200, c) : sendJson(res, 404, { error: "Conversation not found." });
        }
        if (!action && method === "DELETE") {
          await ap.db.deleteConversation(id);
          return sendJson(res, 200, { ok: true });
        }
        if (action === "reply" && method === "POST") {
          const b = await readJson(req, 2e4);
          if (typeof b.text !== "string" || !b.text.trim() || b.text.length > 4e3) {
            return sendJson(res, 400, { error: "Write a reply (up to 4000 characters)." });
          }
          return sendJson(res, 200, await ap.staffReply(id, b.text, b.learn !== false));
        }
        if (action === "file" && method === "POST") {
          const mime = String(req.headers["content-type"] ?? "").split(";")[0].trim();
          const name = decodeURIComponent(String(req.headers["x-file-name"] ?? "file"));
          const caption = decodeURIComponent(String(req.headers["x-caption"] ?? ""));
          if (caption.length > 1e3) return sendJson(res, 400, { error: "The caption is too long." });
          try {
            const bytes = await readRawBody(req, 20 * 1024 * 1024);
            return sendJson(res, 200, await ap.staffSendFile(id, bytes, mime, name, caption));
          } catch (e) {
            const message = e.message === "too_large" ? "That file is larger than 20 MB." : e.message;
            return sendJson(res, 400, { error: message });
          }
        }
        if (action === "mode" && method === "POST") {
          const b = await readJson(req, 2e3);
          if (b.mode !== "ai" && b.mode !== "staff") return sendJson(res, 400, { error: "Mode must be ai or staff." });
          return sendJson(res, 200, await ap.setMode(id, b.mode));
        }
        if (action === "zoom" && method === "POST") {
          const b = await readJson(req, 2e3);
          let startMs;
          if (b.startAt != null && b.startAt !== "") {
            startMs = typeof b.startAt === "string" ? Date.parse(b.startAt) : NaN;
            if (!Number.isFinite(startMs) || startMs < Date.now() - 6e4 || startMs > Date.now() + 90 * 864e5) {
              return sendJson(res, 400, { error: "Pick a time in the next 90 days." });
            }
          }
          try {
            return sendJson(res, 200, await ap.startZoom(id, { startMs, ai: typeof b.ai === "boolean" ? b.ai : void 0 }));
          } catch (e) {
            return sendJson(res, 400, { error: e.message });
          }
        }
        if (action === "approval" && method === "POST") {
          const b = await readJson(req, 2e3);
          if (b.decision !== "approve" && b.decision !== "decline") {
            return sendJson(res, 400, { error: "Decision must be approve or decline." });
          }
          return sendJson(res, 200, await ap.resolveApproval(id, b.decision, "from the dashboard"));
        }
        if (action === "seen" && method === "POST") {
          await ap.markSeen(id);
          return sendJson(res, 200, { ok: true });
        }
      }
      if (path === "/api/autopilot/meetings" && method === "GET") {
        if (process.env.VERCEL) {
          await ap.collectMeetingRecords().catch(() => void 0);
          await ap.db.flush().catch(() => void 0);
        }
        return sendJson(res, 200, { meetings: await ap.meetings() });
      }
      if (path === "/api/autopilot/meetings/receptionist" && method === "POST") {
        const b = await readJson(req, 2e3);
        if (typeof b.convId !== "string" || !b.convId) return sendJson(res, 400, { error: "Pick a meeting." });
        try {
          await ap.addReceptionist(b.convId, typeof b.botId === "string" && b.botId ? b.botId : void 0);
          await ap.db.flush();
          return sendJson(res, 200, { meetings: await ap.meetings() });
        } catch (e) {
          return sendJson(res, 400, { error: e.message });
        }
      }
      if (path === "/api/autopilot/meetings/plan" && method === "POST") {
        const b = await readJson(req, 4e4);
        if (typeof b.text !== "string" || !b.text.trim() || b.text.length > 4e3) {
          return sendJson(res, 400, { error: "Tell the AI who the meeting is with and what it is about." });
        }
        return sendJson(res, 200, await ap.planMeeting(b.text.trim(), b.draft ?? void 0));
      }
      if (path === "/api/autopilot/meetings" && method === "POST") {
        const b = await readJson(req, 4e4);
        try {
          const result = await ap.createPlannedMeeting(b.draft, b.sendWhatsApp === true, typeof b.ai === "boolean" ? b.ai : void 0);
          await ap.db.flush();
          return sendJson(res, 200, result);
        } catch (e) {
          return sendJson(res, 400, { error: e.message });
        }
      }
      if (path === "/api/autopilot/activity" && method === "GET") {
        return sendJson(res, 200, { activity: await ap.db.activity(150) });
      }
      if (path === "/api/autopilot/simulate" && method === "POST") {
        if (!simLimit(ip)) return sendJson(res, 429, { error: "Too many test messages. Wait a moment." });
        const b = await readJson(req, 2e4);
        if (typeof b.text !== "string" || !b.text.trim() || b.text.length > 4e3) {
          return sendJson(res, 400, { error: "Type a test message." });
        }
        const data = await ap.training();
        const route = data.whatsappRoutes.find((r) => r.id === b.routeId);
        const phone = typeof b.phone === "string" && /^\d{6,15}$/.test(b.phone) ? b.phone : "971500000000";
        const conv = await ap.handleIncoming(
          {
            lineId: `test-${route?.phoneNumberId || route?.id || "line"}`,
            from: phone,
            name: typeof b.name === "string" ? b.name.slice(0, 60) : "Test client",
            messageId: `sim-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            type: "text",
            text: b.text
          },
          { test: true }
        );
        return sendJson(res, 200, conv);
      }
      if (path === "/api/autopilot/check" && method === "POST") {
        const data = await ap.training();
        const results = [];
        const s = data.settings;
        if (s.aiEnabled && providerReady(cfg, s.aiProvider)) {
          try {
            const r = await callProvider(
              cfg,
              s.aiProvider,
              s.aiProvider === "gemini" ? s.geminiModel : s.aiProvider === "relevance" ? s.relevanceAgentId : s.aiModel,
              [{ role: "user", content: "Reply with the single word OK." }],
              s.relevanceAgentId
            );
            results.push({ name: "AI", ok: true, detail: `${r.provider} (${r.model}) answered.` });
          } catch (e) {
            results.push({ name: "AI", ok: false, detail: e.message });
          }
        } else {
          results.push({ name: "AI", ok: false, detail: "AI is off or its key is not set on the server. Taught answers only." });
        }
        if (!cfg.whatsapp.token) {
          results.push({ name: "WhatsApp", ok: false, detail: "WHATSAPP_TOKEN is not set." });
        } else {
          const lines = data.whatsappRoutes.filter((r) => r.enabled && r.phoneNumberId);
          if (!lines.length) results.push({ name: "WhatsApp", ok: false, detail: "No line has a Phone number ID yet (Train AI \u2192 WhatsApp lines)." });
          for (const l of lines) {
            try {
              const info = await lineInfo(cfg, l.phoneNumberId);
              results.push({ name: `WhatsApp \xB7 ${l.label}`, ok: true, detail: `${info.name || "Line"} ${info.number}`.trim() });
            } catch (e) {
              results.push({ name: `WhatsApp \xB7 ${l.label}`, ok: false, detail: e.message });
            }
          }
          if (!cfg.whatsapp.appSecret || !cfg.whatsapp.verifyToken) {
            results.push({ name: "WhatsApp webhook", ok: false, detail: "Set WHATSAPP_APP_SECRET and WHATSAPP_VERIFY_TOKEN." });
          }
        }
        if (!googleReady(cfg)) {
          results.push({ name: "Google Calendar", ok: false, detail: "Service account not set (GOOGLE_SERVICE_ACCOUNT_EMAIL, GOOGLE_PRIVATE_KEY)." });
        } else {
          const cals = Array.from(
            new Set([cfg.google.calendarId, ...data.whatsappRoutes.map((r) => r.calendarId ?? "")].filter(Boolean))
          );
          if (!cals.length) results.push({ name: "Google Calendar", ok: false, detail: "No calendar ID set (GOOGLE_CALENDAR_ID or per line)." });
          for (const cal of cals) {
            try {
              const now = /* @__PURE__ */ new Date();
              await busyTimes(cfg, cal, now, new Date(now.getTime() + 36e5));
              results.push({ name: `Calendar \xB7 ${cal}`, ok: true, detail: "Readable." });
            } catch (e) {
              results.push({ name: `Calendar \xB7 ${cal}`, ok: false, detail: e.message });
            }
          }
        }
        if (!zoomReady(cfg)) {
          results.push({ name: "Zoom", ok: false, detail: "Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID and ZOOM_CLIENT_SECRET." });
        } else {
          try {
            results.push({ name: "Zoom", ok: true, detail: await checkZoom(cfg) });
          } catch (e) {
            results.push({ name: "Zoom", ok: false, detail: e.message });
          }
        }
        return sendJson(res, 200, { results });
      }
      return sendJson(res, 404, { error: "Not found." });
    } catch (e) {
      const msg = e.message;
      if (msg === "too_large") return sendJson(res, 413, { error: "The request is too large." });
      if (e instanceof SyntaxError) return sendJson(res, 400, { error: "The request was not valid." });
      return sendJson(res, 502, { error: msg || "Server error." });
    }
  };
  const handler = (req, res, next) => {
    handle(req, res, next).catch((e) => {
      if (!res.headersSent) sendJson(res, 500, { error: e.message || "Server error." });
    });
  };
  const live = createLive({
    db: () => autopilotFor(getConfig).db,
    checkPass: (pass) => safeEqual(pass, getConfig().password),
    summary: (c) => c.lineId === MEETING_LINE ? null : summary(c)
  });
  return Object.assign(handler, { live });
}

// server/vercel-handler.ts
if (!process.env.DATA_DIR) process.env.DATA_DIR = "/tmp/almahy-data";
var api = createApiHandler(() => process.env);
var server = createServer((req, res) => {
  api(req, res, () => {
    res.statusCode = 404;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Not found." }));
  });
});
server.on("upgrade", (req, socket, head) => {
  if (!api.live.upgrade(req, socket, head)) socket.destroy();
});
var vercel_handler_default = server;
export {
  vercel_handler_default as default
};
/*! Bundled license information:

react/cjs/react.production.min.js:
  (**
   * @license React
   * react.production.min.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)

react/cjs/react.development.js:
  (**
   * @license React
   * react.development.js
   *
   * Copyright (c) Facebook, Inc. and its affiliates.
   *
   * This source code is licensed under the MIT license found in the
   * LICENSE file in the root directory of this source tree.
   *)
*/
