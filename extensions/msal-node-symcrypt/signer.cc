// Copyright (c) Microsoft Corporation. Licensed under the MIT License.
#include <node_api.h>
#include <filesystem>
#include <memory>
#include <mutex>
#ifdef _WIN32
#include <windows.h>
#else
#include <dlfcn.h>
#endif
// The Linux compatibility SAL macros conflict with libstdc++ internal identifiers.
#include <symcrypt.h>

namespace {
// Bind to the exact siblings of this addon, not a soname, DLL search path or cwd.
struct Provider {
    decltype(&SymCryptMlDsakeyAllocate) allocate{};
    decltype(&SymCryptMlDsakeyFree) release{};
    decltype(&SymCryptMlDsakeySetValue) set{};
    decltype(&SymCryptMlDsakeyGetValue) get{};
    decltype(&SymCryptMlDsaSign) sign{};
    bool ready = false;
};
Provider api;
std::once_flag initialized;

void initialize() {
#ifdef _WIN32
    HMODULE self;
    wchar_t file[32768];
    if (!GetModuleHandleExW(GET_MODULE_HANDLE_EX_FLAG_FROM_ADDRESS |
        GET_MODULE_HANDLE_EX_FLAG_UNCHANGED_REFCOUNT, reinterpret_cast<LPCWSTR>(&initialize), &self)) return;
    const auto len = GetModuleFileNameW(self, file, 32768);
    if (!len || len == 32768) return;
    const auto path = std::filesystem::path(file).parent_path() / L"symcrypt.dll";
    if (!path.is_absolute()) return;
    const auto module = LoadLibraryExW(path.c_str(), nullptr, LOAD_LIBRARY_SEARCH_SYSTEM32);
    auto symbol = [module](const char* name) { return GetProcAddress(module, name); };
#else
    Dl_info info{};
    if (!dladdr(reinterpret_cast<const void*>(&initialize), &info) || !info.dli_fname) return;
    const auto path = std::filesystem::path(info.dli_fname).parent_path() / "libsymcrypt.so.103.13.0";
    if (!path.is_absolute()) return;
    const auto module = dlopen(path.c_str(), RTLD_NOW | RTLD_LOCAL);
    auto symbol = [module](const char* name) { return dlsym(module, name); };
#endif
    if (!module) return;
    // Keep the library loaded until process exit, including across worker teardown.
    const auto init = reinterpret_cast<decltype(&SymCryptModuleInitEx)>(symbol("SymCryptModuleInitEx"));
    api.allocate = reinterpret_cast<decltype(api.allocate)>(symbol("SymCryptMlDsakeyAllocate"));
    api.release = reinterpret_cast<decltype(api.release)>(symbol("SymCryptMlDsakeyFree"));
    api.set = reinterpret_cast<decltype(api.set)>(symbol("SymCryptMlDsakeySetValue"));
    api.get = reinterpret_cast<decltype(api.get)>(symbol("SymCryptMlDsakeyGetValue"));
    api.sign = reinterpret_cast<decltype(api.sign)>(symbol("SymCryptMlDsaSign"));
    api.ready = init && api.allocate && api.release && api.set && api.get && api.sign &&
        init(103, 13) == SYMCRYPT_NO_ERROR;
}

struct Key {
    PSYMCRYPT_MLDSAKEY handle;
    size_t signature_size;
    ~Key() { if (handle) api.release(handle); }
};

napi_value fail(napi_env env, const char* message) {
    napi_throw_error(env, nullptr, message);
    return nullptr;
}

napi_value sign(napi_env env, napi_callback_info info) {
    size_t argc = 1, len;
    bool buffer;
    void *state, *message, *out;
    napi_value arg, signature;
    if (napi_get_cb_info(env, info, &argc, &arg, nullptr, &state) != napi_ok || argc != 1 ||
        napi_is_buffer(env, arg, &buffer) != napi_ok || !buffer ||
        napi_get_buffer_info(env, arg, &message, &len) != napi_ok) return fail(env, "Expected message Buffer");
    const auto key = static_cast<Key*>(state);
    if (napi_create_buffer(env, key->signature_size, &out, &signature) != napi_ok ||
        api.sign(key->handle, static_cast<PCBYTE>(message), len, nullptr, 0, 0,
            static_cast<PBYTE>(out), key->signature_size) != SYMCRYPT_NO_ERROR)
        return fail(env, "SymCrypt signing failed");
    return signature;
}

napi_value import_seed(napi_env env, napi_callback_info info) {
    size_t argc = 2, len;
    napi_value args[2], signer, pub, fn;
    void *seed, *out;
    double id;
    bool buffer;
    if (napi_get_cb_info(env, info, &argc, args, nullptr, nullptr) != napi_ok || argc != 2 ||
        napi_get_value_double(env, args[0], &id) != napi_ok || !(id == 1 || id == 2 || id == 3) ||
        napi_is_buffer(env, args[1], &buffer) != napi_ok || !buffer ||
        napi_get_buffer_info(env, args[1], &seed, &len) != napi_ok || len != 32)
        return fail(env, "Expected ML-DSA parameter set and 32-byte seed");
    const auto param = static_cast<int>(id);
    constexpr size_t pub_sizes[] = {1312, 1952, 2592}, sig_sizes[] = {2420, 3309, 4627};
    std::unique_ptr<Key> key(new (std::nothrow) Key{nullptr, sig_sizes[param - 1]});
    if (!key || !(key->handle = api.allocate(static_cast<SYMCRYPT_MLDSA_PARAMS>(param))) ||
        api.set(static_cast<PCBYTE>(seed), len, SYMCRYPT_MLDSAKEY_FORMAT_PRIVATE_SEED, 0, key->handle))
        return fail(env, "SymCrypt private seed import failed");
    if (napi_create_buffer(env, pub_sizes[param - 1], &out, &pub) != napi_ok ||
        api.get(key->handle, static_cast<PBYTE>(out), pub_sizes[param - 1], SYMCRYPT_MLDSAKEY_FORMAT_PUBLIC_KEY, 0) ||
        napi_create_object(env, &signer) != napi_ok ||
        napi_create_function(env, "sign", NAPI_AUTO_LENGTH, sign, key.get(), &fn) != napi_ok ||
        napi_set_named_property(env, signer, "sign", fn) != napi_ok ||
        napi_set_named_property(env, signer, "publicKey", pub) != napi_ok ||
        napi_add_finalizer(env, fn, key.get(), [](napi_env, void* p, void*) { delete static_cast<Key*>(p); },
            nullptr, nullptr) != napi_ok) return fail(env, "SymCrypt signer initialization failed");
    key.release();
    return signer;
}
} // namespace

NAPI_MODULE_INIT() {
    try { std::call_once(initialized, initialize); }
    catch (...) { return fail(env, "Cannot initialize packaged SymCrypt"); }
    if (!api.ready) return fail(env, "Incompatible packaged SymCrypt ABI");
    napi_value fn;
    if (napi_create_function(env, "importSeed", NAPI_AUTO_LENGTH, import_seed, nullptr, &fn) != napi_ok ||
        napi_set_named_property(env, exports, "importSeed", fn) != napi_ok) return fail(env, "Cannot create addon");
    return exports;
}
