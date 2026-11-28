const mongoose=require("mongoose");
const Enum = require("../constants/enums");

//الحضور
const attendanceSchema=new mongoose.Schema({
    childrenId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Children",
        required:true
    },
    classroomsId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Classroom",
        required:true
    },
    date:{ 
        type:Date,
        required:true,
        default:Date.now
    },
    status:{
        type:String,
        //حاضر او غائب
        enum:Enum.ATTENDANCE_STATUS,
        default:"present",
        required:true
    },
},{
    timestamps:true,
    toJSON:{virtuals:true}
});
const Attendance=mongoose.model("Attendance",attendanceSchema);

module.exports=Attendance;