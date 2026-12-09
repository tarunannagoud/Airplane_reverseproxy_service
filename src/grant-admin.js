const { Roles, User, sequelize } = require("./models");

async function grantAdmin(email) {
  if (!email || email.endsWith("@eagle-flight.example")) {
    throw new Error("Supply the email of an existing regular account.");
  }

  await sequelize.transaction(async transaction => {
    const user = await User.findOne({ where: { email }, transaction, lock: transaction.LOCK.UPDATE });
    if (!user) throw new Error("No account matches that email.");
    const [role] = await Roles.findOrCreate({ where: { name: "admin" }, transaction });
    await user.addRole(role, { transaction });
  });
  console.log("Administrator role granted.");
}

grantAdmin(process.argv[2]?.trim().toLowerCase()).catch(error => {
  const expected = error.message === "Supply the email of an existing regular account." || error.message === "No account matches that email.";
  console.error(expected ? error.message : "Could not grant the administrator role.");
  process.exitCode = 1;
}).finally(() => sequelize.close());
