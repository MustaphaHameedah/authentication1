const express = require("express");
require("./config/database");
const userRouter = require("./routes/userRoute");

const app = express();
const port = 5656;

app.use(express.json());
app.use(userRouter);

app.listen(port, () => {
  console.log(`Server is running on port: ${port}`);
});
