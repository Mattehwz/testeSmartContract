// test/benchmark/1000-votes-10-runs-MAINNET-SIM.js
const { ethers } = require("hardhat");
const { performance } = require("perf_hooks");

describe("BENCHMARK FINAL TCC: 1000 votos únicos × 10 execuções (Simulação Mainnet Ethereum)", function () {
  this.timeout(1200000); // 20 minutos

  const NUM_VOTERS = 1000;
  const RUNS = 10;
  const allResults = [];

  it(`Executa ${RUNS} rodadas completas com 1000 votos únicos cada (reset total)`, async function () {
    console.log(`Iniciando ${RUNS} execuções independentes de 1000 votos cada...\n`);

    for (let run = 1; run <= RUNS; run++) {
      // Deploy novo contrato a cada rodada
      const Voting = await ethers.getContractFactory("Voting");
      const voting = await Voting.deploy();
      await voting.waitForDeployment();

      // Prepara 1000 eleitores únicos com saldo
      const defaultSigners = await ethers.getSigners();
      const voters = defaultSigners.slice(0, 20);
      const rich = defaultSigners[0];

      for (let i = 20; i < NUM_VOTERS; i++) {
        const wallet = ethers.Wallet.createRandom().connect(ethers.provider);
        await rich.sendTransaction({
          to: wallet.address,
          value: ethers.parseEther("0.1"),
        }).then(tx => tx.wait());
        voters.push(wallet);
      }

      console.log(`Rodada ${run}/${RUNS} → contrato + 1000 eleitores prontos`);

      const latencies = [];
      const gasUsedList = [];
      const startTotal = performance.now();

      await Promise.all(
        voters.map(voter => {
          const start = performance.now();
          return voting.connect(voter).vote(0)
            .then(tx => tx.wait())
            .then(receipt => {
              const end = performance.now();
              latencies.push(end - start);
              gasUsedList.push(Number(receipt.gasUsed));
            });
        })
      );

      const endTotal = performance.now();
      const durationSec = (endTotal - startTotal) / 1000;

      latencies.sort((a, b) => a - b);
      gasUsedList.sort((a, b) => a - b);

      const result = {
        run,
        durationSec,
        throughput: NUM_VOTERS / durationSec,
        p50Latency: latencies[Math.floor(latencies.length * 0.5)],
        p90Latency: latencies[Math.floor(latencies.length * 0.9)],
        avgGas: Math.round(gasUsedList.reduce((a, b) => a + b, 0) / gasUsedList.length),
        totalGas: gasUsedList.reduce((a, b) => a + b, 0),
      };

      allResults.push(result);
      console.log(`Rodada ${run} concluída → ${durationSec.toFixed(2)}s | ${result.throughput.toFixed(1)} votos/s\n`);
    }

    // === MÉDIAS FINAIS ===
    const avg = {
      durationSec: avgOf(allResults, "durationSec"),
      throughput: avgOf(allResults, "throughput"),
      p50Latency: avgOf(allResults, "p50Latency"),
      p90Latency: avgOf(allResults, "p90Latency"),
      avgGas: Math.round(avgOf(allResults, "avgGas")),
      totalGas: Math.round(avgOf(allResults, "totalGas")),
    };

    // Simulação real na Ethereum Mainnet (nov/2025): gas price médio 2.5 Gwei, ETH ~$2.750 USD
    const gasPriceGwei = 2.5;
    const ethPriceUSD = 2750;
    const costPer1000USD = (avg.totalGas * gasPriceGwei * 1e-9 * ethPriceUSD);

    console.log("=".repeat(95));
    console.log("            RESULTADO FINAL — MÉDIA DE 10 EXECUÇÕES — SIMULAÇÃO MAINNET");
    console.log("=".repeat(95));
    console.log(`Total de votos por eleição         : 1.000`);
    console.log(`Número de execuções                : ${RUNS}`);
    console.log(`Tempo médio por eleição            : ${avg.durationSec.toFixed(2)} segundos`);
    console.log(`Throughput médio                   : ${avg.throughput.toFixed(1)} votos/segundo`);
    console.log(`Latência mediana (p50)             : ${avg.p50Latency.toFixed(1)} ms`);
    console.log(`Latência p90                       : ${avg.p90Latency.toFixed(1)} ms`);
    console.log(`Gas médio por voto                 : ${avg.avgGas.toLocaleString()} gas`);
    console.log(`Gas total por eleição (1.000 votos): ${avg.totalGas.toLocaleString()} gas`);
    console.log(`Custo total da eleição em dólares  : US$ ${costPer1000USD.toFixed(4)}`);
    console.log("=".repeat(95));
  });

  function avgOf(arr, key) {
    return arr.reduce((sum, r) => sum + r[key], 0) / arr.length;
  }
});