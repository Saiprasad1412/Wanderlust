if(process.env.NODE_ENV != "production"){
    require("dotenv").config();
}
const express = require("express");
const app = express();const {amenityOptions,ruleOptions}=require("./utils/propertyFeatures");app.locals.amenityOptions=amenityOptions;app.locals.ruleOptions=ruleOptions;
const path = require("path");
const mongoose = require("mongoose");
const Listing = require("./models/listing.js");
const addRatings = require("./utils/addRatings.js");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const wrapAsync = require("./utils/wrapAsync.js");
const ExpressError = require("./utils/ExpressError.js"); const {publicError}=require("./utils/publicErrors"); app.locals.googleEnabled=false;
const session = require("express-session");
const MongoStore = require('connect-mongo');
const flash = require("connect-flash");
const passport = require("passport");
const localStrategy = require("passport-local").Strategy;
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const User = require("./models/user.js");
const generateRandomUsername = require('./utils/generateUsername');

const wishlistRoutes = require("./routes/wishlist");
const userRoutes = require("./routes/user.js")
const listingRoutes = require("./routes/listing.js");
const reviewRoutes = require("./routes/review.js");
const bookingRoutes = require("./routes/booking.js");

app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
app.use(express.static(path.join(__dirname, "public"))); app.use("/vendor/maplibre",express.static(path.join(__dirname,"node_modules","maplibre-gl","dist")));
if (process.env.LOCAL_PREVIEW === "1" && process.env.ATLAS_URL?.startsWith("mongodb://127.0.0.1:27219/")) app.use("/preview-uploads",express.static(path.join(__dirname,".local","uploads"),{setHeaders:res=>res.set("X-Content-Type-Options","nosniff")}));
// Verify the original webhook bytes before parsing JSON or starting a session.
app.post("/bookings/webhook", express.raw({ type: "application/json" }), require("./controllers/booking").webhook);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.engine("ejs", ejsMate);

const isPreview = process.env.VERCEL_ENV === "preview";
const dbUrl = isPreview ? process.env.PREVIEW_ATLAS_URL : process.env.ATLAS_URL;

if (isPreview && (!dbUrl || dbUrl === process.env.ATLAS_URL || !process.env.PREVIEW_SESSION_SECRET)) {
    app.use((req, res) => {
        res.status(503).render("error.ejs", {
            err: new ExpressError(503, "The preview needs a dedicated database and session configuration."),
            currentPath: req.path,
            currUser: null,
            success: [],
            error: [],
        });
    });
    module.exports = app;
    return;
}

const sessionSecret = isPreview ? process.env.PREVIEW_SESSION_SECRET : process.env.SECRET;
function renderServiceUnavailable(req,res){res.locals.currentPath=req.path;res.locals.currUser=null;res.locals.success=[];res.locals.error=[];if(req.get("accept")?.includes("application/json")||req.is("application/json"))return res.status(503).json({error:"Service temporarily unavailable. Please retry."});res.status(503).render("error.ejs",{err:publicError(new ExpressError(503,"Unavailable"))});}
if(!dbUrl||!/^mongodb(?:\+srv)?:\/\//.test(dbUrl)||!sessionSecret){
 app.get("/healthz",(req,res)=>res.status(503).json({status:"unavailable"})); app.use(renderServiceUnavailable);
 if(require.main===module&&!process.env.VERCEL)app.listen(process.env.PORT||8080,()=>console.log("WanderLust configuration unavailable"));
 module.exports=app;return;
}
const importDemo=process.env.WANDERLUST_DEMO_IMPORT==="APPLY_LABELED_DEMO_ONLY",archiveLegacy=process.env.WANDERLUST_ARCHIVE_LEGACY_DEMO==="ARCHIVE_EXACT_SEED_ONLY"; let catalogReady=!importDemo&&!archiveLegacy;
const initialization=main().then(() => {
    console.log("Connected to database");
}).catch((err) => {
    console.error("Database connection unavailable",err?.name||"Error");
});

async function main() {
    await mongoose.connect(dbUrl,{serverSelectionTimeoutMS:10000});
    if(importDemo){
      const {importCatalog}=require("./init/import-demo-catalog.cjs");
      const dry=await importCatalog(false);
      console.log("Labeled demo catalog dry run:",JSON.stringify(dry));
      const applied=await importCatalog(true);
      console.log("Labeled demo catalog ready:",JSON.stringify(applied));
    }
    if(archiveLegacy){const result=await require('./init/archive-legacy-demo.cjs').archiveLegacyDemo();console.log('Legacy demo archive:',JSON.stringify(result));}
    catalogReady=true;

}

const store = MongoStore.create({
    mongoUrl: dbUrl, mongoOptions:{serverSelectionTimeoutMS:10000},
    crypto: {
        secret: sessionSecret,
    },
    touchAfter: 24 * 3600,
});
store.on("error", (err) => {
    console.error("Session store unavailable",err?.name||"Error")
});

const sessionOptions = {
    store,
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
    cookie:{
        expires: Date.now()+7*24*60*60*1000,
        maxAge: 7*24*60*60*1000,
        httpOnly: true
    },
};

app.get("/healthz",(req,res)=>res.status(mongoose.connection.readyState===1&&catalogReady?200:503).json({status:mongoose.connection.readyState===1&&catalogReady?"ready":"unavailable"}));app.use((req,res,next)=>mongoose.connection.readyState===1&&catalogReady?next():renderServiceUnavailable(req,res)); app.use(session(sessionOptions));
app.use(flash())

app.use(passport.initialize());
app.use(passport.session());
passport.use(new localStrategy(
  { usernameField: 'email' },
  User.authenticate()
));

app.locals.googleEnabled=Boolean(process.env.CLIENT_ID&&process.env.CLIENT_SECRET&&process.env.GOOGLE_CALLBACK_URL&&process.env.CLIENT_ID!=="preview-only"&&process.env.CLIENT_SECRET!=="preview-only");if(app.locals.googleEnabled)passport.use(new GoogleStrategy({
    clientID: process.env.CLIENT_ID,
    clientSecret: process.env.CLIENT_SECRET,
    callbackURL: process.env.GOOGLE_CALLBACK_URL,
  },
   async (accessToken, refreshToken, profile, done) => {
    try {
      const email = profile.emails?.[0]?.value;

      if (!email) {
        return done(new Error('No email found from Google account.'));
      }

      let user = await User.findOne({ email });

      if (!user) {
        user = await User.create({
          googleId: profile.id,
          email: email,
          username: generateRandomUsername(profile.displayName),
          name: profile.displayName,
          profilePicture: profile.photos?.[0]?.value,
        });
      } else if (!user.googleId) {
        user.googleId = profile.id;
        await user.save();
      }

      return done(null, user);
    } catch (err) {
      return done(err);
    }
  }
));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user;
    res.locals.currentPath = req.path; res.locals.currentMapView = req.path==="/listing" && req.query.view==="map";
    next();
});

// Routes
app.use("/listing", listingRoutes);
app.use("/listing/:id/reviews", reviewRoutes);
app.use("/", userRoutes);
app.use("/wishlist", wishlistRoutes);
app.use("/bookings", bookingRoutes);

app.get("/", wrapAsync(async (req, res) => {
  const [allListings,destinations] = await Promise.all([
    Listing.find({archivedDemo:{$ne:true}}).sort({_id:-1}).limit(16).populate("reviews","rating isSample").lean(),
    Listing.aggregate([
      {$match:{archivedDemo:{$ne:true},location:{$type:"string",$ne:""},country:{$type:"string",$ne:""}}},
      {$sort:{_id:-1}},{$group:{_id:{location:"$location",country:"$country"},count:{$sum:1}}},
      {$sort:{count:-1,"_id.location":1}},{$limit:4}
    ])
  ]);
  allListings.forEach(addRatings);
  const selected=[],categories=new Set();
  for(const stay of allListings){if(selected.length===4)break;if(stay.category&&!categories.has(stay.category)){selected.push(stay);categories.add(stay.category)}}
  for(const stay of allListings){if(selected.length===4)break;if(!selected.includes(stay))selected.push(stay)}
  res.render("./listings/index.ejs",{stays:selected,destinations});
}));

// Error Handlers
app.all("*", (req, res, next) => next(new ExpressError(404, "Page not found")));
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    const info=publicError(err);
    if(info.status>=500)console.error("Request failed",info.status,err?.name||"Error",err?.code||"");
    if(req.get("accept")?.includes("application/json")||req.is("application/json")||req.path==="/listing/suggestions")return res.status(info.status).json({error:info.message});
    res.locals.currentPath=req.path;res.locals.currUser=req.user||null;res.locals.success=res.locals.success||[];res.locals.error=res.locals.error||[];
    res.status(info.status).render("error.ejs",{err:info},(renderError,html)=>{if(renderError){console.error("Recovery page failed",renderError.name);return res.type("text").send(info.message)}res.send(html)});
});

if (require.main === module && !process.env.VERCEL) {
    const port = process.env.PORT || 8080;
    const listen=()=>app.listen(port,()=>console.log("App listening on port "+port));
    if(importDemo||archiveLegacy){
      initialization.then(()=>{if(catalogReady)listen();else process.exit(1)});
    }else listen();
}

module.exports = app;