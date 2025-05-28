import dotenv from "dotenv";
dotenv.config();
import mongoose from "mongoose";
import app from "./src/index.js"


const PORT = process.env.PORT || 5000;

//app.listen(PORT, ()=> {
 // console.log(`Server Running on port ${PORT}`);
//});

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
  })
  .catch((error) => {
    console.error('MongoDB connection failed', error);
  });


app.get('/', (req, res) => {
  res.send('Hello from Render!');
});



