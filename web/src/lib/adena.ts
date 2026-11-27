interface AdenaResponse<T = unknown> {
  code: number;
  status: "success" | "failure";
  type: string;
  message: string;
  data: T;
}

interface AdenaAccountData {
  address: string;
  coins: string;
  chainId: string;
  accountNumber: string;
  sequence: string;
}

interface AdenaContractResult {
  hash?: string;
}

interface AdenaProvider {
  AddEstablish: (name: string) => Promise<AdenaResponse>;
  GetAccount: () => Promise<AdenaResponse<AdenaAccountData>>;
  SwitchNetwork?: (chainId: string) => Promise<AdenaResponse>;
  DoContract: (params: {
    messages: Array<{
      type: "/vm.m_call";
      value: {
        caller: string;
        send: string;
        pkg_path: string;
        func: string;
        args: string[];
      };
    }>;
    gasFee: number;
    gasWanted: number;
    memo?: string;
  }) => Promise<AdenaResponse<AdenaContractResult>>;
}

declare global {
  interface Window {
    adena?: AdenaProvider;
  }
}

export function isAdenaInstalled(): boolean {
  return typeof window !== "undefined" && typeof window.adena !== "undefined";
}

export async function connectAdena(): Promise<{
  address: string;
  coins: string;
  chainId: string;
}> {
  if (!window.adena) {
    throw new Error("Adena Wallet extension not detected. Install Adena or use Demo Mode.");
  }
  await window.adena.AddEstablish("Verdict");
  const acct = await window.adena.GetAccount();
  if (acct.status !== "success" || !acct.data?.address) {
    throw new Error(acct.message || "Unable to read Adena account");
  }
  return {
    address: acct.data.address,
    coins: acct.data.coins,
    chainId: acct.data.chainId,
  };
}

export async function executeRealmCall(params: {
  caller: string;
  pkgPath: string;
  func: string;
  args: string[];
  sendUgnot?: number;
  memo?: string;
}): Promise<string> {
  if (!window.adena) {
    throw new Error("Adena Wallet is not connected");
  }
  const send =
    params.sendUgnot && params.sendUgnot > 0 ? `${params.sendUgnot}ugnot` : "";

  const res = await window.adena.DoContract({
    messages: [
      {
        type: "/vm.m_call",
        value: {
          caller: params.caller,
          send,
          pkg_path: params.pkgPath,
          func: params.func,
          args: params.args,
        },
      },
    ],
    gasFee: 100_000,
    gasWanted: 15_000_000,
    memo: params.memo ?? `Verdict: ${params.func}`,
  });

  if (res.status !== "success") {
    throw new Error(res.message || `Transaction ${params.func} rejected`);
  }
  return res.data?.hash ?? "submitted";
}
