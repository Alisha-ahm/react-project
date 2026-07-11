import React, {useState} from 'react'
import { Link, useLocation } from 'react-router-dom' // Added useLocation
import { useEffect, useContext } from 'react'
import { SocketContext } from '../context/SocketContext'
import { useNavigate } from 'react-router-dom'
import LiveMap from '../components/LiveMap'

const Riding = () => {
    const [showPaymentPanel, setShowPaymentPanel] = useState(false)
    const [paymentMethod, setPaymentMethod] = useState('cash')
    const [cardDetails, setCardDetails] = useState('')
    const [paymentMessage, setPaymentMessage] = useState('')
    const location = useLocation()
    const { ride } = location.state || {} // Retrieve ride data
    const { socket } = useContext(SocketContext)
    const navigate = useNavigate()

    socket.on("ride-ended", () => {
        navigate('/home')
    })


    return (
        <div className='h-screen'>
            <Link to='/home' className='fixed right-2 top-2 h-10 w-10 bg-white flex items-center justify-center rounded-full'>
                <i className="text-lg font-medium ri-home-5-line"></i>
            </Link>
            <div className='h-1/2'>
                <LiveMap />

            </div>
            <div className='h-1/2 p-4'>
                <div className='flex items-center justify-between'>
                    <img className='h-12' src="https://swyft.pl/wp-content/uploads/2023/05/how-many-people-can-a-uberx-take.jpg" alt="" />
                    <div className='text-right'>
                        <h2 className='text-lg font-medium capitalize'>{ride?.captain.fullname.firstname}</h2>
                        <h4 className='text-xl font-semibold -mt-1 -mb-1'>{ride?.captain.vehicle.plate}</h4>
                        <p className='text-sm text-gray-600'>Maruti Suzuki Alto</p>

                    </div>
                </div>

                <div className='flex gap-2 justify-between flex-col items-center'>
                    <div className='w-full mt-5'>

                        <div className='flex items-center gap-5 p-3 border-b-2'>
                            <i className="text-lg ri-map-pin-2-fill"></i>
                            <div>
                                <h3 className='text-lg font-medium'>562/11-A</h3>
                                <p className='text-sm -mt-1 text-gray-600'>{ride?.destination}</p>
                            </div>
                        </div>
                        <div className='flex items-center gap-5 p-3'>
                            <i className="ri-currency-line"></i>
                            <div>
                                <h3 className='text-lg font-medium'>PKR {ride?.fare} </h3>
                                <p className='text-sm -mt-1 text-gray-600'>Cash Cash</p>
                            </div>
                        </div>
                    </div>
                </div>
                <button
                onClick={() => setShowPaymentPanel(true)}
                 className='w-full mt-5 bg-green-600 text-white font-semibold p-2 rounded-lg'>
                Make a Payment</button>
                {showPaymentPanel && (
  <div className='mt-4 border rounded-lg p-4 bg-gray-50'>
    <h3 className='font-semibold mb-3'>Choose Payment Method</h3>

    <div className='flex gap-4 mb-3'>
      <label className='flex items-center gap-2'>
        <input
          type='radio'
          name='payment'
          value='cash'
          checked={paymentMethod === 'cash'}
          onChange={() => setPaymentMethod('cash')}
        />
        Cash
      </label>

      <label className='flex items-center gap-2'>
        <input
          type='radio'
          name='payment'
          value='card'
          checked={paymentMethod === 'card'}
          onChange={() => setPaymentMethod('card')}
        />
        Card
      </label>
    </div>

    {paymentMethod === 'card' && (
      <input
        id='cardDetails'
        name='cardDetails'
        type='text'
        placeholder='Enter card details'
        value={cardDetails}
        onChange={(e) => setCardDetails(e.target.value)}
        className='w-full border p-2 rounded mb-3'
      />
    )}

    <button
      onClick={() => {
        if (paymentMethod === 'cash') {
          setPaymentMessage('Payment successful with cash.')
        } else if (cardDetails.trim()) {
          setPaymentMessage('Payment successful with card.')
        } else {
          alert('Please enter card details')
          return
        }

        setShowPaymentPanel(false)
      }}
      className='w-full bg-green-600 text-white p-2 rounded'
    >
      Pay Now
    </button>

    {paymentMessage && (
      <p className='mt-3 text-green-600 font-medium'>{paymentMessage}</p>
    )}
  </div>
)}
            </div>
        </div>
    )
}

export default Riding