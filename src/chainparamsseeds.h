#ifndef BITCOIN_CHAINPARAMSSEEDS_H
#define BITCOIN_CHAINPARAMSSEEDS_H
#include <array>
#include <cstdint>

// BIP155 IPv4 13.61.173.199:9333
static const uint8_t chainparams_seed_main[] = {
    0x01,0x04,0x0d,0x3d,0xad,0xc7,0x24,0x75
};
static const std::array<uint8_t, 0> chainparams_seed_test{};
static const std::array<uint8_t, 0> chainparams_seed_testnet4{};
static const std::array<uint8_t, 0> chainparams_seed_signet{};
#endif // BITCOIN_CHAINPARAMSSEEDS_H
