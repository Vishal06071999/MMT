require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { ethers } = require("ethers");

const app = express();

app.use(cors());
app.use(express.json());

const provider = new ethers.JsonRpcProvider(process.env.RPC);

const ABI = [

    "function currentPrice() view returns(uint256)",

    "function getPendingROI(address) view returns(uint256)",

    "function getUserDeposits(address) view returns(tuple(uint256 usdtAmount,uint256 tokenAmount,uint256 claimed,uint256 startTime,uint256 lastClaim,uint256 maxPayout,uint256 roiRate,bool active,uint256 depositBlock)[])",

    "function getIncomeHistory(address) view returns(tuple(uint256 amount,uint256 level,uint256 time,uint256 blockNumber,string incomeType,address from)[])",

    "function getUserTransactions(address) view returns(tuple(uint256 amount,uint256 time,uint256 blockNumber,string txType)[])",

    "function getTeamUsers(address) view returns(address[])",

    "function getUserDashboard(address) view returns(bool registered,bool activated,uint256 minted,uint256 staked,uint256 roiPending,uint256 directCount,uint256 teamCount)",

    "function getUserActivationStatus(address) view returns(bool registered,bool hasMinted,bool hasStaked,bool isActivated)",

    "function getGlobalStats() view returns(uint256,uint256,uint256,uint256,uint256,uint256,uint256,uint256)",

    "function users(address) view returns(uint256 id,address sponsor,bool registered,uint256 totalDirects,uint256 totalTeam,uint256 directBusiness,uint256 teamBusiness,uint256 totalDepositedUSDT,uint256 totalMintedMMT,uint256 totalClaimed,uint256 totalEarned,uint256 totalBurnedMMT,uint256 totalStakedMMT,uint256 activeDeposits,uint256 completedDeposits,uint256 boosterROI,bool boosterAchieved,uint256 registrationTime,uint256 registrationBlock,bool hasFirstDeposit)",

    "function roiIncome(address) view returns(uint256)",

    "function levelIncome(address) view returns(uint256)",

    "function totalROIIncome(address) view returns(uint256)",

    "function totalLevelIncome(address) view returns(uint256)"
];

const contract = new ethers.Contract(
    process.env.CONTRACT,
    ABI,
    provider
);

function format(v) {
    return ethers.formatEther(v);
}

app.get("/", (req, res) => {
    res.json({
        status: "running"
    });
});



/*
=========================================
CURRENT TOKEN PRICE
=========================================
*/

function bigintToString(obj) {
    return JSON.parse(
        JSON.stringify(
            obj,
            (_, value) =>
                typeof value === "bigint"
                    ? value.toString()
                    : value
        )
    );
}

app.get("/price", async (req, res) => {

    try {

        const price = await contract.currentPrice();

        res.json({
            price: format(price)
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});



/*
=========================================
GLOBAL STATS
=========================================
*/

app.get("/stats", async (req, res) => {

    try {

        const stats = await contract.getGlobalStats();

        res.json({

            users: stats[0].toString(),
            depositedUSDT: format(stats[1]),
            mintedMMT: format(stats[2]),
            burnedMMT: format(stats[3]),
            stakedMMT: format(stats[4]),
            roiPaid: format(stats[5]),
            levelPaid: format(stats[6]),
            supply: format(stats[7])

        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});



/*
=========================================
USER COMPLETE PROFILE
=========================================
*/

app.get("/user/:wallet", async (req, res) => {

    try {

        const wallet = req.params.wallet;

        const user = await contract.users(wallet);

        const dashboard =
            await contract.getUserDashboard(wallet);

        const activation =
            await contract.getUserActivationStatus(wallet);

        const pendingROI =
            await contract.getPendingROI(wallet);

        const roi =
            await contract.roiIncome(wallet);

        const level =
            await contract.levelIncome(wallet);

        const totalROI =
            await contract.totalROIIncome(wallet);

        const totalLevel =
            await contract.totalLevelIncome(wallet);

        res.json({

            wallet,

            id: user.id.toString(),

            sponsor: user.sponsor,

            registered: user.registered,

            totalDirects: user.totalDirects.toString(),

            totalTeam: user.totalTeam.toString(),

            directBusiness: format(user.directBusiness),

            teamBusiness: format(user.teamBusiness),

            totalDepositedUSDT:
                format(user.totalDepositedUSDT),

            totalMintedMMT:
                format(user.totalMintedMMT),

            totalClaimed:
                format(user.totalClaimed),

            totalEarned:
                format(user.totalEarned),

            totalBurnedMMT:
                format(user.totalBurnedMMT),

            totalStakedMMT:
                format(user.totalStakedMMT),

            boosterROI:
                user.boosterROI.toString(),

            boosterAchieved:
                user.boosterAchieved,

            pendingROI:
                format(pendingROI),

            roiIncome:
                format(roi),

            levelIncome:
                format(level),

            totalROIIncome:
                format(totalROI),

            totalLevelIncome:
                format(totalLevel),

            dashboard,

            activation

        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



/*
=========================================
USER DEPOSITS
=========================================
*/

app.get("/deposits/:wallet", async (req, res) => {

    try {

        const data =
            await contract.getUserDeposits(
                req.params.wallet
            );

        res.json(bigintToString(data));

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



/*
=========================================
ROI HISTORY
=========================================
*/

app.get("/roi/:wallet", async (req, res) => {

    try {

        const deposits =
            await contract.getUserDeposits(
                req.params.wallet
            );

        const result = deposits.map(x => ({

            usdtAmount:
                format(x.usdtAmount),

            claimed:
                format(x.claimed),

            maxPayout:
                format(x.maxPayout),

            roiRate:
                x.roiRate.toString(),

            active:
                x.active

        }));

        res.json(result);

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



/*
=========================================
LEVEL INCOME
=========================================
*/

app.get("/income/:wallet", async (req, res) => {
    try {

        const records = await contract.getIncomeHistory(
            req.params.wallet
        );

        const result = records.map(item => ({
            amount: ethers.formatEther(item.amount),
            level: Number(item.level),
            timestamp: Number(item.time),
            date: new Date(
                Number(item.time) * 1000
            ).toISOString(),
            blockNumber: Number(item.blockNumber),
            incomeType: item.incomeType,
            from: item.from
        }));

        res.json({
            success: true,
            count: result.length,
            data: result
        });

    } catch (err) {

        res.status(500).json({
            success: false,
            error: err.message
        });

    }
});



/*
=========================================
TRANSACTIONS
=========================================
*/

app.get("/transactions/:wallet", async (req, res) => {

    try {

        const data =
            await contract.getUserTransactions(
                req.params.wallet
            );

        res.json(bigintToString(data));

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



/*
=========================================
DOWNLINE
=========================================
*/

app.get("/downline/:wallet", async (req, res) => {

    try {

        const data =
            await contract.getTeamUsers(
                req.params.wallet
            );

        res.json({
            count: data.length,
            users: data
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



/*
=========================================
FULL DASHBOARD
=========================================
*/

app.get("/dashboard/:wallet", async (req, res) => {

    try {

        const wallet = req.params.wallet;

        const [
            user,
            deposits,
            income,
            txs,
            team,
            price
        ] = await Promise.all([

            contract.users(wallet),

            contract.getUserDeposits(wallet),

            contract.getIncomeHistory(wallet),

            contract.getUserTransactions(wallet),

            contract.getTeamUsers(wallet),

            contract.currentPrice()

        ]);

        res.json(
            bigintToString({
                currentPrice: format(price),
                user,
                deposits,
                levelIncomeHistory: income,
                transactions: txs,
                downlineCount: team.length,
                downline: team
            })
        );

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});



app.listen(process.env.PORT, () => {

    console.log(
        "API Running : " + process.env.PORT
    );

});